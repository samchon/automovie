import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieHumanInput,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePartModel,
  IAutoMovieProductionReader,
  IAutoMovieResult,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerExecution, IAutoMovieCompilerGenerator, IAutoMovieCompilerPin } from "../../session";
import { finding } from "../diagnostics/finding";
import { collectionKey } from "../records/inputs/collectionKey";
import { isWornBy } from "../rig-reading/isWornBy";
import { rigFinding } from "../rig-reading/rigFinding";
import { sessionRigReaders } from "../rig-reading/sessionRigReaders";
import { DECLARATION_KINDS } from "../test/DECLARATION_KINDS";
import { box } from "../test/box";
import { stillBall } from "../test/stillBall";
import { stillFilm } from "../test/stillFilm";
import type { ISession } from "./ISession";
import { createSession } from "./createSession";
import { modelProviders } from "./modelProviders";
import { registerPartModelQueries } from "./part-model/registerPartModelQueries";
import { productionServices } from "./productionServices";

test.each(["optional", "required", "absent"])("staging uses the generator's %s drawn reader", (mode) => {
  const stage = stillBall("orchard-stage");
  const body = stage.bodies[0]!;
  const rig = body.rig;
  assert.ok(rig.type === "rig");
  const calls: string[] = [];
  let versions = 0;
  const binding = {
    requiresDrawn: mode !== "optional",
    rig: () => {
      calls.push("rig");
      return { success: true as const, value: rig };
    },
    ...(mode !== "absent" && {
      drawn: () => {
        calls.push("drawn");
        return { success: true as const, value: { ball: 0 } };
      },
    }),
  };
  const crops = { type: "fruit", nameField: "label" };
  const products = ["restExtent"];
  const durability: Record<string, 0 | 1 | 2> = { orchard: 2 };
  const stagings: Record<string, IAutoMovieCompilerGenerator.IStaging> = { orchard: binding };
  const generators: IAutoMovieCompilerGenerator[] = [{
    get version() { ++versions; return "orchard:1"; },
    products: { orchard: products } as IAutoMovieCompilerGenerator["products"],
    rows: { orchard: { crops } },
    durability,
    staging: stagings,
    install() {
      calls.push("install");
      return () => ({
        product: (() => {
          calls.push("product");
          return { success: true, value: null };
        }) as never,
      });
    },
  }];
  const session = createSession({ generators }, productionServices);
  try {
    // Edits to the caller's arrays and descriptors must not reconfigure a live session.
    generators.length = products.length = 0;
    binding.requiresDrawn = !binding.requiresDrawn;
    crops.nameField = "renamed";
    // The kinds are built when a declaration first needs them, from what the session took.
    binding.rig = () => assert.fail("A reader that replaced the taken one was read");
    durability.orchard = 0;
    delete stagings.orchard;
    const orchard = {
      type: "orchard", id: "plums", crops: [{ label: "ripe", shape: box() }],
    } as unknown as IAutoMovieHumanInput;
    const staging = {
      ...stage,
      bodies: [{ ...body, rig: { type: "reference", target: "orchard", id: orchard.id } as never }],
    };
    assert.ok(session.database.submit("", [orchard, staging]).success);
    const forest = session.database.snapshot("")!;
    assert.equal(forest.kinds.get("orchard")?.durability, 2);
    const shapes = forest.collections.get(collectionKey("model", [
      { type: orchard.type, id: orchard.id }, { type: "fruit", id: "ripe" },
    ]));
    assert.deepEqual([...(shapes?.members.keys() ?? [])], ["box"]);
    assert.deepEqual(calls, []);
    const compile = () => session.open("").staging.compile({ staging: stage.id });
    const result = compile();
    if (mode === "absent") {
      assert.ok(!result.success);
      assert.ok(result.errors.some((finding) => finding.kind === "unsupported"));
    } else assert.ok(result.success);
    assert.deepEqual(compile(), result);
    const expected = mode === "required" ? ["rig", "drawn"] : ["rig"];
    assert.deepEqual(calls, expected);
    const view = session.open("");
    for (let i = 0; i < 2; ++i) view.model.product(orchard, { type: "restExtent" });
    assert.deepEqual(calls, [...expected, "install", "product", "product"]);
    assert.equal(versions, 1);
  } finally {
    session.database.close();
  }
});

test.each([8, 12, 16])("undo forwards the retained play with %i warnings per registered rig", (count) => {
  for (const actors of [["a"], ["a", "a"], ["a", "b"]]) {
    const stage = stillBall("orchard-stage");
    const body = stage.bodies[0]!;
    const rig = body.rig;
    assert.ok(rig.type === "rig");
    const executed: string[] = [];
    const generator: IAutoMovieCompilerGenerator = {
      products: { orchard: [] } as IAutoMovieCompilerGenerator["products"],
      staging: { orchard: {
        rig: (_, key) => ({
          success: true,
          value: { ...rig, id: key.id },
          warnings: Array.from({ length: count }, (_, i) => rigFinding({
            kind: "range", severity: "warning", segments: ["crops", i], value: i,
            expected: "One sample", reason: "Repeated measurement", fix: "Choose one sample",
          })),
        }),
      } },
      install() { throw new Error("Unexpected model read"); },
    };
    const session = createSession({
      generators: [generator],
      observe(event) { if (event.type === "execute") executed.push(event.name); },
    }, productionServices);
    const db = session.database;
    const ownKeys = Reflect.ownKeys;
    const kept = db.store.opaqueKept;
    const get = kept.get;
    try {
      const roots = [...new Set(actors)].map((id) => ({
        type: "orchard", id, crops: Array.from({ length: count }, (_, i) => i),
      }) as unknown as IAutoMovieHumanInput);
      const original = {
        ...stage,
        bodies: actors.map((id, index) => ({
          ...body, id: "body-" + index,
          rig: { type: "reference", target: "orchard", id } as never,
        })),
      };
      assert.ok(db.submit("", [...roots, original]).success);
      const motion = () => session.open("").staging.motion({ staging: original.id });
      const initial = motion();
      assert.ok(initial.success);
      assert.equal(initial.warnings?.filter((row) => row.reason === "Repeated measurement").length,
        count * actors.length);
      const records = [...db.store.records.values()];
      const child = records.find(({ query }) => query.name === "stagingCompilation.playedContent");
      const parent = records.find(({ query }) => query.name === "stagingCompilation.played");
      assert.ok(child?.answer && parent?.answer);
      const held = child.answer;
      assert.equal(parent.answer, held);
      assert.equal(parent.owners.answer, child.owners.answer);
      assert.ok(db.store.opaqueKept.has(held));
      const rows = held.warnings!.filter((row) => row.reason === "Repeated measurement");
      assert.equal(rows.length, count * actors.length);
      const paths = new Map<object, string[]>();
      function mark(value: unknown, path: string): void {
        if (typeof value !== "object" || value === null) return;
        const names = paths.get(value);
        if (names) names.push(path);
        else paths.set(value, [path]);
        for (const [key, item] of Object.entries(value)) mark(item, path + "." + key);
      }
      rows.forEach((row, i) => mark(row, "warning." + i));
      assert.equal(paths.size, 3 * roots.length * count + actors.length * (5 * count + 1));
      assert.ok(db.submit("", { update: [{ ...original, gravity: { x: 0, y: -9, z: 0 } }] }).success);
      assert.ok(motion().success);
      assert.ok(db.submit("", { update: [structuredClone(original)] }).success);
      executed.length = 0;
      const revisited: string[][] = [];
      const inspected: string[][] = [];
      let forwarded = 0;
      kept.get = (item) => {
        const owners = get.call(kept, item);
        if (item === held && owners) ++forwarded;
        const names = paths.get(item);
        if (names) inspected.push(names);
        return owners;
      };
      Reflect.ownKeys = (value) => {
        const names = paths.get(value);
        if (names) revisited.push(names);
        return ownKeys(value);
      };
      const undo = motion();
      Reflect.ownKeys = ownKeys;
      kept.get = get;
      assert.deepEqual(undo, initial);
      assert.ok(!executed.includes("stagingCompilation.playedContent"));
      assert.equal(parent.answer, held);
      assert.equal(parent.owners.answer, child.owners.answer);
      assert.equal(forwarded, 1);
      assert.deepEqual(inspected, []);
      assert.deepEqual(revisited, []);
    } finally {
      Reflect.ownKeys = ownKeys;
      kept.get = get;
      db.close();
    }
  }
});

test("closing a view after its last inline read leaves the live entry independently usable", () => {
  const session = createSession({}, productionServices);
  try {
    let closed = false;
    const live = session.open("");
    const inline = session.open("", () => closed).with(box());
    const observed = live.trace!(() => inline.trace!((request) => {
      const result = request.run({}, (context) => ({
        success: true, value: context.member("model", "box")?.id,
      }));
      closed = true;
      return result.value;
    }));
    const incomplete = { complete: false, digest: null };
    assert.deepEqual(observed, {
      value: { value: "box", dependency: incomplete }, dependency: incomplete,
    });
    const rejected = inline.run({}, () => assert.fail("A closed view ran"));
    assert.ok(!rejected.success);
    assert.equal(rejected.errors[0].kind, "stale");
    const current = live.trace!((request) => request.run({}, (context) => ({
      success: true, value: context.member("model", "box") === undefined,
    })));
    assert.ok(current.dependency.complete);
    assert.deepEqual(current.value, { success: true, value: true });
  } finally {
    session.database.close();
  }
});

test("generator relation fields follow the active declaration and its pin", () => {
  const generator: IAutoMovieCompilerGenerator = {
    products: { shell: [], attachment: [] } as IAutoMovieCompilerGenerator["products"],
    staging: { shell: { coverField: "base" }, attachment: { wearerField: "carrier" } },
    install() { throw new Error("Reading a relation needs no model"); },
  };
  const session = createSession({ generators: [generator] }, productionServices);
  try {
    const db = session.database;
    const shell = (id: string) => ({
      type: "shell", id: "outer", base: { type: "reference", target: "model", id },
    }) as unknown as IAutoMovieModelDeclaration;
    const attachment = {
      type: "attachment", id: "basket", carrier: { type: "reference", target: "shell", id: "outer" },
    } as unknown as IAutoMovieModelDeclaration;
    assert.ok(db.submit("", [shell("first"), attachment]).success);
    const { relations } = sessionRigReaders(db.snapshot("")!.kinds, () => assert.fail("Unexpected part-model read"));
    const carrier = db.register<string, string | null, never>({
      name: "test.carrier",
      execute(context, { input }) {
        const names = isWornBy(context, relations);
        return { success: true, value: names.wearer({ target: attachment.type, id: input }) };
      },
    });
    const pin = db.pin("");
    function check(source: string | typeof pin, expected: string): void {
      const result = db.bind(source, [])({}, (context) => {
        const actual = carrier(context, { input: "basket" });
        assert.ok(actual.success);
        assert.equal(actual.value, isWornBy(context, relations).figure({ target: "model", id: expected }));
        return actual;
      });
      assert.ok(result.success);
    }
    try {
      check("", "first");
      assert.ok(db.submit("", { update: [shell("second")] }).success);
      check("", "second");
      check(pin, "first");
      assert.ok(db.submit("", { update: [shell("first")] }).success);
      check("", "first");
    } finally {
      pin.release();
    }
  } finally {
    session.database.close();
  }
});

test("a session knows the kinds of its generators before the built-in ones, each once", () => {
  const generator: IAutoMovieCompilerGenerator = {
    products: { orchard: [], model: ["restExtent"] } as IAutoMovieCompilerGenerator["products"],
    install() { throw new Error("Knowing the kinds installs nothing"); },
  };
  const session = createSession({ generators: [generator] }, productionServices);
  try {
    assert.ok(session.database.submit("", [box()]).success);
    const { kinds } = session.database.snapshot("")!;
    assert.deepEqual([...kinds.keys()].slice(0, 2), ["orchard", "model"]);
    assert.equal(kinds.size, DECLARATION_KINDS.size + 1);
    // A product that reads no rig extends a built-in declaration and keeps its owner.
    assert.equal(kinds.get("model"), DECLARATION_KINDS.get("model"));
  } finally {
    session.database.close();
  }
});

test("conflicting generator owners fail in both families before installing either provider", () => {
  for (const order of [["a", "b"], ["b", "a"]]) {
    const generators = order.map((version): IAutoMovieCompilerGenerator => ({
      version,
      products: { orchard: ["rig"] } as IAutoMovieCompilerGenerator["products"],
      install() { throw new Error("Installed a conflicting provider"); },
    }));
    const session = createSession({ generators }, productionServices);
    try {
      assert.ok(session.database.submit("", [box()]).success);
      const view = session.open("");
      for (const family of ["model", "staging"] as const)
        assert.throws(() => view[family], /Two model providers name "orchard"\./u);
    } finally {
      session.database.close();
    }
  }
});

function prepare(session: ISession, source: IAutoMovieSequence): IAutoMovieProductionReader {
  assert.ok(session.database.submit("", [source]).success);
  const result: ReturnType<IAutoMovieCompilerFilm["prepare"]> = session.open("").film.prepare("film");
  assert.ok(result.success);
  return result.value;
}

function samples(film: IAutoMovieCompilerFilm, reader: IAutoMovieProductionReader): string {
  const first: ReturnType<typeof reader.read> = reader.read(0);
  const next: ReturnType<typeof reader.frame> = reader.frame(1);
  const events: ReturnType<typeof film.events> = film.events(reader);
  assert.ok(first.success && next.success && events.success);
  return AutoMovieGeometryPlainContentOperations.digestPlainContent([first, next, reader.batch([1, 0, 1, 0.25, -1]), events]);
}

function exposure(reader: IAutoMovieProductionReader): number {
  const current: ReturnType<typeof reader.read> = reader.read(0);
  assert.ok(current.success && current.value.picture.type === "play");
  return current.value.picture.view.exposure;
}

test("reuse a fixed camera across exposure and gate edits while matching fresh and uncached reads", (): void => {
  const calls: string[] = [];
  const session: ISession = createSession({
    observe(event: IAutoMovieCompilerExecution): void {
      if (event.type === "service" && event.name.startsWith("film.")) calls.push(event.name);
    },
  }, productionServices);
  const film: IAutoMovieCompilerFilm = session.open("").film;
  function check(source: IAutoMovieSequence, expected: string[]): IAutoMovieProductionReader {
    const reader: IAutoMovieProductionReader = prepare(session, source);
    assert.deepEqual(calls.splice(0).sort(), expected);
    const actual: string = samples(film, reader);
    assert.equal(samples(film, prepare(session, structuredClone(source))), actual);
    assert.deepEqual(calls, []);
    for (const props of [{}, { capacity: 0 }]) {
      const fresh: ISession = createSession(props, productionServices);
      try {
        assert.equal(samples(fresh.open("").film, prepare(fresh, source)), actual);
      } finally {
        fresh.database.close();
      }
    }
    return reader;
  }
  const first: IAutoMovieProductionReader = check(stillFilm(100, 0), ["film.exposure", "film.frame", "film.projection"]);
  const before: string = samples(film, first);
  const pin: IAutoMovieCompilerPin = session.pin("");
  const brighter: IAutoMovieProductionReader = check(stillFilm(200, 0), ["film.exposure"]);
  const original: ReturnType<IAutoMovieCompilerFilm["prepare"]> = pin.film.prepare("film");
  assert.ok(original.success);
  assert.equal(samples(pin.film, original.value), before);
  pin.release();
  const stale: ReturnType<IAutoMovieCompilerFilm["prepare"]> = pin.film.prepare("film");
  assert.ok(!stale.success);
  assert.equal(stale.errors[0].kind, "stale");
  assert.deepEqual(calls, []);
  // ISO doubles at a fixed aperture and shutter. Allow one binary64 step at two.
  assert.ok(nclose(exposure(brighter) / exposure(first), 2, 2 * Number.EPSILON));
  const shifted: IAutoMovieProductionReader = check(stillFilm(200, 1), ["film.projection"]);
  assert.notEqual(samples(film, brighter), samples(film, shifted));
  // One that only moved in its file is measured by nothing again.
  check({ ...stillFilm(200, 1), location: { file: "film.ts", line: 50, column: 1 } }, []);
  session.database.close();
  assert.equal(samples(film, first), before);
  assert.equal(samples(film, original.value), before);
  assert.deepEqual(calls, []);
});

test("a generator of the caller adds its kind of declaration and answers for its products", (): void => {
  const asked: string[] = [];
  // Its input would stand in `IAutoMovieGeneratorInputs`, which this package must not widen for itself.
  const orchard = { type: "orchard", id: "plums" } as unknown as IAutoMovieHumanInput;
  const generator: IAutoMovieCompilerGenerator = {
    products: { orchard: ["restExtent"] } as IAutoMovieCompilerGenerator["products"],
    install: () => () => ({
      product: ((_subject: unknown, { type }: { type: string }) => {
        asked.push(type);
        return { success: true, value: null };
      }) as never,
    }),
  };
  const session: ISession = createSession({ generators: [generator] }, productionServices);
  assert.ok(session.database.submit("", [orchard]).success);
  session.open("").model.product(orchard, { type: "restExtent" });
  assert.deepEqual(asked, ["restExtent"]);
  session.database.close();
  const plain: ISession = createSession({}, productionServices);
  assert.ok(!plain.database.submit("", [orchard]).success);
  plain.database.close();
});

test("a camera that stands inside of a body violates its clearance at every sample", (): void => {
  const session: ISession = createSession({}, productionServices);
  const film: IAutoMovieCompilerFilm = session.open("").film;
  const inspected: ReturnType<typeof film.inspect> = film.inspect({
    check: "clearance", target: "camera", interval: [0, 1],
    grid: { rate: { numerator: 2, denominator: 1 }, origin: 0 },
    subject: { type: "retained", entryId: "play", production: prepare(session, stillFilm(100, 0, 0)) },
  });
  assert.ok(inspected.success);
  assert.deepEqual(inspected.value.samples.map((sample) => sample.result), ["violated", "violated"]);
  session.database.close();
});

test("CAP03 edit clock operations preserve 2N timing, cuts, repeated ids, qualified scenes and lens invariance", (): void => {
  const baseShot = stillFilm(100, 0).entries[0]!;
  assert.ok(baseShot.type === "play" && baseShot.shot.type === "shot");
  const templateShot = baseShot.shot;
  const templateStaging = stillBall("shared-staging");
  const templateBody = templateStaging.bodies[0]!;
  assert.ok(templateBody.rig.type === "rig");
  const templateRig = templateBody.rig;

  for (const count of [8, 16]) {
    const buildDocs = (options?: {
      readonly focalLength?: number;
      readonly firstEnd?: number;
      readonly lateMoment?: boolean;
      readonly duplicateSecond?: boolean;
      readonly namedMoment?: boolean;
    }) => {
      const staging = {
        ...templateStaging,
        id: "shared-staging",
        bodies: Array.from({ length: count }, (_, i) => ({
          ...templateBody,
          id: `body-${i}`,
          rig: { ...templateRig, id: `rig-${i}` },
        })),
      };
      const sharedScene = {
        type: "scene" as const,
        id: "shared-scene",
        name: null,
        staging: { type: "reference" as const, target: "staging" as const, id: staging.id },
        environment: null,
      };
      const shots: IAutoMovieShot[] = Array.from({ length: count }, (_, i) => ({
        ...templateShot,
        id: `shot-${i}`,
        // First play owns an identically named local scene (qualified same-name scene); all others reference the shared top-level scene.
        scene: i === 0
          ? {
              type: "scene" as const,
              id: "shared-scene",
              name: "LocalSameName",
              staging: { type: "reference" as const, target: "staging" as const, id: staging.id },
              environment: null,
            }
          : { type: "reference" as const, target: "scene" as const, id: sharedScene.id },
        source: {
          start: { type: "second", seconds: 0 },
          end: options?.lateMoment && i === count - 1
            ? { type: "moment", path: ["missing-moment"], passes: [], side: "at", offset: 0 }
            : options?.namedMoment && i === 0
              ? { type: "moment", path: ["end"], passes: [], side: "at", offset: 0 }
              : { type: "second", seconds: i === 0 && options?.firstEnd !== undefined ? options.firstEnd : 2 },
        },
        lens: {
          ...templateShot.lens,
          focalLength: options?.focalLength ?? templateShot.lens.focalLength,
        },
      }));
      const entries: IAutoMovieSequence["entries"] = Array.from({ length: count }, (_, i) => ({
        type: "play",
        id: options?.duplicateSecond && i === 1 ? "play-0" : `play-${i}`,
        shot: { type: "reference", target: "shot", id: `shot-${i}` },
        playbackRate: 1,
        trim: null,
        transition: null,
      }));
      const sequence: IAutoMovieSequence = {
        type: "sequence",
        id: "cap03-film",
        name: "CAP03",
        rate: { numerator: 24, denominator: 1 },
        entries,
      };
      return [staging, sharedScene, ...shots, sequence] as const;
    };

    const PICTURE_FIELDS: ReadonlySet<string> = new Set([
      "lens",
      "placement",
      "focus",
      "exposure",
      "lightSet",
      "practicalSurfaces",
      "surfaceGraphics",
      "fonts",
      "flames",
      "adjustments",
    ]);
    const pictureReadsByShot: Map<string, number> = new Map();
    const totalPictureReads = (): number =>
      [...pictureReadsByShot.values()].reduce((a, b) => a + b, 0);
    const watchShots = (): void => {
      // Clear any reads caused by `database.submit` diffing the prior snapshot.
      pictureReadsByShot.clear();
      const members = session.database.snapshot("")?.collections.get(collectionKey("shot"))?.members;
      if (!members) return;
      for (const [shotId, member] of members) {
        const original = member.fields;
        const proxied = new Proxy(original, {
          get(target, prop) {
            if (prop === "get") {
              return (key: string) => {
                if (PICTURE_FIELDS.has(key))
                  pictureReadsByShot.set(shotId, (pictureReadsByShot.get(shotId) ?? 0) + 1);
                return target.get(key);
              };
            }
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        });
        Object.defineProperty(member, "fields", { value: proxied, configurable: true });
      }
    };
    let stagingBodyRowVisits: number = 0;
    let stagingBodiesScans: number = 0;
    const rawBodiesByMember: WeakMap<object, readonly unknown[]> = new WeakMap();
    const watchStagingBodies = (): void => {
      const member = session.database
        .snapshot("")
        ?.collections.get(collectionKey("staging"))
        ?.members.get("shared-staging");
      if (member) {
        let rawBodies = rawBodiesByMember.get(member);
        if (rawBodies === undefined) {
          const current = member.data.bodies as readonly unknown[] | undefined;
          if (!Array.isArray(current)) return;
          rawBodies = [...current];
          rawBodiesByMember.set(member, rawBodies);
        }
        const proxiedBodies = new Proxy(rawBodies, {
          get(target, prop, receiver) {
            if (prop === Symbol.iterator) ++stagingBodiesScans;
            else if (typeof prop === "string" && /^\d+$/u.test(prop))
              ++stagingBodyRowVisits;
            return Reflect.get(target, prop, receiver);
          },
        });
        (member.immutable as Set<object> | undefined)?.add(proxiedBodies);
        Object.defineProperty(member, "data", {
          value: { ...member.data, bodies: proxiedBodies },
          configurable: true,
        });
      }
      stagingBodyRowVisits = 0;
      stagingBodiesScans = 0;
    };

    const calls: string[] = [];
    const session: ISession = createSession({
      observe(event: IAutoMovieCompilerExecution): void {
        if (event.type === "service" && event.name.startsWith("film.")) calls.push(event.name);
      },
    }, productionServices);
    try {
      const film: IAutoMovieCompilerFilm = session.open("").film;
      const baseDocs = buildDocs();
      assert.ok(session.database.submit("", [...baseDocs]).success);
      watchShots();
      watchStagingBodies();

      const layout = film.layout("cap03-film");
      assert.ok(layout.success, JSON.stringify(layout.success ? [] : layout.errors));
      assert.equal(layout.value.duration, 2 * count);
      assert.equal(layout.value.entries.length, count);

      const schedule = film.schedule("cap03-film");
      assert.ok(schedule.success);
      assert.equal(schedule.value.terminal, 2 * count);
      assert.equal(schedule.value.frames.length, 48 * count);

      // Both cut sides at interior boundary t = 2 s.
      const beforeCut = film.anchor({ type: "current", sequenceId: "cap03-film", entryId: "play-0" }, 2, "before");
      const afterCut = film.anchor({ type: "current", sequenceId: "cap03-film", entryId: "play-1" }, 2, "after");
      assert.ok(beforeCut.success && afterCut.success);
      assert.equal(beforeCut.value.entryId, "play-0");
      assert.equal(beforeCut.value.shotSecond, 2);
      assert.equal(afterCut.value.entryId, "play-1");
      assert.equal(afterCut.value.shotSecond, 0);

      // Clock mode never runs `projectStaging`'s full-mode `bodies` projection loop.
      assert.equal(stagingBodiesScans, 0);

      const events = film.events("cap03-film");
      assert.ok(events.success);

      // Clock operations trigger zero picture/projection services and zero shot picture-field reads.
      assert.deepEqual(calls, []);
      assert.equal(totalPictureReads(), 0);

      // Lens-only edit leaves clock answers identical with zero picture services or picture reads.
      assert.ok(session.database.submit("", [...buildDocs({ focalLength: 85 })]).success);
      watchShots();
      assert.deepEqual(film.layout("cap03-film"), layout);
      assert.deepEqual(film.schedule("cap03-film"), schedule);
      assert.deepEqual(
        film.anchor({ type: "current", sequenceId: "cap03-film", entryId: "play-1" }, 2, "after"),
        afterCut,
      );
      assert.deepEqual(calls, []);
      assert.equal(totalPictureReads(), 0);

      // Named moment end resolves edit clock with zero shot picture-field reads.
      assert.ok(session.database.submit("", [...buildDocs({ namedMoment: true })]).success);
      watchShots();
      const namedLayout = film.layout("cap03-film");
      assert.ok(namedLayout.success);
      assert.equal(totalPictureReads(), 0);

      // Changing first play's source end shifts the edit clock and moves play-1 start from 2 s to 1 s with zero picture reads.
      assert.ok(session.database.submit("", [...buildDocs({ firstEnd: 1 })]).success);
      watchShots();
      const shortened = film.layout("cap03-film");
      assert.ok(shortened.success);
      assert.equal(shortened.value.duration, 2 * count - 1);
      const shiftedAfter = film.anchor({ type: "current", sequenceId: "cap03-film", entryId: "play-1" }, 1, "after");
      assert.ok(shiftedAfter.success);
      assert.equal(shiftedAfter.value.entryId, "play-1");
      assert.equal(shiftedAfter.value.shotSecond, 0);
      assert.equal(totalPictureReads(), 0);

      // Current-entry inspect projects picture fields ONLY for the selected entry (`shot-1`), leaving unrelated entries at 0.
      const inspected = film.inspect({
        check: "clearance",
        target: "camera",
        interval: [1, 2],
        grid: { rate: { numerator: 2, denominator: 1 }, origin: 0 },
        subject: { type: "current", sequenceId: "cap03-film", entryId: "play-1" },
      });
      assert.ok(inspected.success);
      assert.equal(inspected.value.samples.length, 2);
      assert.ok((pictureReadsByShot.get("shot-1") ?? 0) > 0, "selected camera inspect must read picture fields");
      for (let i: number = 0; i < count; ++i)
        if (i !== 1)
          assert.equal(pictureReadsByShot.get(`shot-${i}`) ?? 0, 0, `unrelated shot-${i} picture read during inspect`);

      // Positive control & #8753 repeated staging projection proof:
      // Full prepare reads picture fields across all shots, yet shares the pure staging
      // projection across all N shots targeting `shared-staging` (N body-row visits, not N^2).
      pictureReadsByShot.clear();
      assert.ok(session.database.submit("", [...baseDocs]).success);
      // Warm staging compilation separately so `watchStagingBodies` isolates Film's full-mode projection visits.
      assert.ok(session.open("").staging.compile({ staging: "shared-staging" }).success);
      watchShots();
      watchStagingBodies();
      const prepared = film.prepare("cap03-film");
      assert.ok(prepared.success);
      for (let i: number = 0; i < count; ++i)
        assert.ok((pictureReadsByShot.get(`shot-${i}`) ?? 0) > 0, `prepare must read shot-${i} picture fields`);
      assert.equal(stagingBodiesScans, 1);
      assert.equal(stagingBodyRowVisits, count);
      const retainedAfter = film.anchor(
        { type: "retained", production: prepared.value, entryId: "play-1" },
        2,
        "after",
      );
      assert.ok(retainedAfter.success);
      assert.deepEqual(retainedAfter.value, afterCut.value);

      // Repeat prepare on the same unchanged declarations also projects `shared-staging` at most once per request.
      stagingBodiesScans = 0;
      stagingBodyRowVisits = 0;
      const preparedWarm = film.prepare("cap03-film");
      assert.ok(preparedWarm.success);
      assert.equal(stagingBodiesScans, 1);
      assert.equal(stagingBodyRowVisits, count);

      // Distinct environment/ground positive control: shot-0 uses `env-a` while shots 1..N-1 share `environment: null`,
      // requiring exactly 2 full-mode staging projections (2 * N body-row visits).
      const envA = { type: "environment" as const, id: "env-a", entries: [] };
      const splitDocs = buildDocs().map((doc) =>
        doc.type === "shot" && doc.id === "shot-0" && doc.scene.type === "scene"
          ? {
              ...doc,
              scene: {
                ...doc.scene,
                environment: { type: "reference" as const, target: "environment" as const, id: "env-a" },
              },
            }
          : doc,
      );
      assert.ok(session.database.submit("", [...splitDocs, envA]).success);
      assert.ok(session.open("").staging.compile({ staging: "shared-staging" }).success);
      watchShots();
      watchStagingBodies();
      const splitPrepared = film.prepare("cap03-film");
      assert.ok(splitPrepared.success);
      assert.equal(stagingBodiesScans, 2);
      assert.equal(stagingBodyRowVisits, 2 * count);

      // Repeated entry id keeps the first occurrence and reports the duplicate; invalid late moment fails with edit finding.
      const sharedShot = {
        ...templateShot,
        id: "shared-shot",
        scene: { type: "reference" as const, target: "scene" as const, id: "shared-scene" },
        source: { start: { type: "second" as const, seconds: 0 }, end: { type: "second" as const, seconds: 2 } },
      };
      const dupSequence: IAutoMovieSequence = {
        type: "sequence",
        id: "cap03-dup",
        name: "CAP03Dup",
        rate: { numerator: 24, denominator: 1 },
        entries: [
          { type: "play", id: "play-0", shot: { type: "reference", target: "shot", id: "shared-shot" }, playbackRate: 1, trim: null, transition: null },
          { type: "play", id: "play-0", shot: { type: "reference", target: "shot", id: "shared-shot" }, playbackRate: 1, trim: null, transition: null },
        ],
      };
      assert.ok(session.database.submit("", [...baseDocs, sharedShot]).success);
      const dupLayout = film.layout(dupSequence);
      assert.ok(dupLayout.success);
      assert.equal(dupLayout.value.entries.length, 1);
      assert.equal(dupLayout.value.duration, 2);
      assert.ok(dupLayout.warnings?.some((w) => w.severity === "error" && w.reason.includes("Repeated entry id")));

      assert.ok(session.database.submit("", [...buildDocs({ lateMoment: true })]).success);
      const lateLayout = film.layout("cap03-film");
      assert.ok(lateLayout.success);
      assert.ok(lateLayout.warnings?.some((w) => w.severity === "error" && w.segments.includes("end")));
    } finally {
      session.database.close();
    }
  }
});

test("modelProviders and scoped generators forward injected host.assemble cleanly with real query context and zero casts", (): void => {
  const shared = AutoMovieCompiler.createSharedStore();
  const assembleCalls: string[] = [];
  const fixtureModel = (id: string): IAutoMovieModel => ({
    id,
    name: id,
    origin: "generated",
    parts: [],
    materials: [],
    body: null,
    asset: null,
  });
  const relativeFinding = (
    reason: string,
  ): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> => ({
    domain: "compiler",
    producer: "model.assembly",
    kind: "range",
    severity: "error",
    path: "",
    segments: ["parts"],
    sources: [],
    iterations: [],
    value: null,
    expected: "valid assembled parts",
    reason,
    fix: "Fix the generated parts.",
  });
  const makeHost = (
    mode: "ok" | "partial" | "impossible",
  ): IAutoMovieCompilerModelProvider.IHost => ({
    assemble: (
      context: IAutoMovieCompilerQueryContext,
      input: IAutoMovieCompilerModelProvider.IAssembly,
    ): IAutoMovieResult<
      IAutoMovieModel,
      IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
      IAutoMovieModel | null
    > => {
      // Prove a real session query context was passed (not a null/stub value).
      assert.equal(typeof context.digest(input.id), "string");
      assembleCalls.push(input.id);
      if (mode === "impossible") {
        return {
          success: false,
          value: null,
          errors: [relativeFinding("impossible assembly")],
        };
      }
      if (mode === "partial") {
        return {
          success: false,
          value: fixtureModel(input.id),
          errors: [relativeFinding("recoverable part defect")],
        };
      }
      return { success: true, value: fixtureModel(input.id) };
    },
  });

  const fixtureMaterial: IAutoMovieMaterial = {
    id: "matte",
    name: null,
    baseColor: AutoMovieGeometryMath.srgbHexToLinearColor("#808080"),
    metallic: 0,
    roughness: 0.8,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
  };
  const fixturePart: IAutoMovieModelPart = {
    id: "body",
    name: null,
    geometry: {
      type: "primitive",
      shape: { type: "box", width: 1, height: 1, depth: 1 },
    },
    material: fixtureMaterial.id,
    attachedBone: null,
    transform: null,
  };

  function makeTypedGenerator(
    seenHosts: (IAutoMovieCompilerModelProvider.IHost | undefined)[],
    fallbackModel: (id: string) => IAutoMovieModel,
    emptyAssembly: boolean = false,
  ): IAutoMovieCompilerGenerator {
    return {
      products: { model: ["scene"] },
      install: (
        registry: IAutoMovieCompilerRegistry,
        host?: IAutoMovieCompilerModelProvider.IHost,
      ) => {
        seenHosts.push(host);
        const build = registry.register<
          string,
          IAutoMovieModel,
          IAutoMovieModelReader.Finding,
          IAutoMovieModel | null
        >({
          name: "test.generatedScene",
          execute: (
            context: IAutoMovieCompilerQueryContext,
            key: { readonly input: string },
          ) =>
            host
              ? host.assemble(context, {
                  id: key.input,
                  parts: emptyAssembly ? [] : [fixturePart],
                  materials: emptyAssembly ? [] : [fixtureMaterial],
                })
              : { success: true, value: fallbackModel(key.input) },
        });
        return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerModelProvider.IView => {
          function product<const T extends IAutoMovieCompilerModel.IProduct>(
            ...args: T
          ): IAutoMovieResult<
            IAutoMovieModelProducts[T[1]["type"]],
            IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
            IAutoMovieModelProducts[T[1]["type"]] | null
          >;
          function product(
            source: IAutoMovieCompilerModel.IProduct[0],
            demand: IAutoMovieCompilerModel.IProduct[1],
          ): IAutoMovieResult<
            IAutoMovieModelProducts[keyof IAutoMovieModelProducts],
            IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
            IAutoMovieModelProducts[keyof IAutoMovieModelProducts] | null
          > {
            const id: string =
              typeof source === "string"
                ? source
                : "id" in source
                  ? source.id
                  : "published";
            if (demand.type === "scene") {
              return request.run(
                { selection: { target: "model", id } },
                (context: IAutoMovieCompilerQueryContext) =>
                  build(context, { input: id }),
              );
            }
            return {
              success: false,
              value: null,
              errors: [
                finding(
                  "unsupported",
                  [],
                  [],
                  demand.type,
                  "scene",
                  `Unsupported demand ${demand.type}.`,
                  "Request scene.",
                ),
              ],
            };
          }
          return { product };
        };
      },
    };
  }

  // 1. Scoped Human wrapper in `modelProviders` forwards both scoped registry and `host` verbatim.
  let scopedRegistryUsed: boolean = false;
  const scopedSession: ISession = createSession({ shared }, productionServices);
  try {
    const scopedProviders = modelProviders(
      (registry) => registerPartModelQueries({
        register: registry.register,
        seen: scopedSession.database.seen,
      }),
      undefined,
      (registry) => {
        scopedRegistryUsed = true;
        return registry;
      },
    );
    const viewFactory = scopedProviders[0]!.install(
      scopedSession.database.scopeRegistry(""),
      makeHost("ok"),
    );
    assert.equal(scopedRegistryUsed, true);
    assert.equal(typeof viewFactory, "function");
  } finally {
    scopedSession.database.close();
  }

  // 2. Scoped unversioned generator under `productionServices` + shared store runs lazily on first read
  //    using a real typed `IAutoMovieModelDeclaration` (`box()`), never on declaration submit.
  const productionSeen: (IAutoMovieCompilerModelProvider.IHost | undefined)[] = [];
  const productionGen: IAutoMovieCompilerGenerator = makeTypedGenerator(
    productionSeen,
    fixtureModel,
  );
  const decl: IAutoMovieModelDeclaration = box(2);
  const prodSession: ISession = createSession(
    { shared, generators: [productionGen] },
    productionServices,
  );
  try {
    assert.ok(prodSession.database.submit("", [decl]).success);
    assert.equal(productionSeen.length, 0);
    const scene = prodSession.open("").model.product(decl, { type: "scene" });
    assert.ok(scene.success);
    assert.equal(scene.value.id, decl.id);
    assert.equal(scene.value.parts.length, 1);
    assert.equal(productionSeen.length, 1);
    assert.ok(productionSeen[0] !== undefined);
  } finally {
    prodSession.database.close();
  }

  // 2b. Rejection control: the real injected `host.assemble` rejects an empty assembly with zero readable parts.
  const emptySeen: (IAutoMovieCompilerModelProvider.IHost | undefined)[] = [];
  const emptyGen: IAutoMovieCompilerGenerator = makeTypedGenerator(
    emptySeen,
    fixtureModel,
    true,
  );
  const emptySession: ISession = createSession(
    { shared, generators: [emptyGen] },
    productionServices,
  );
  try {
    assert.ok(emptySession.database.submit("", [decl]).success);
    const rejected = emptySession.open("").model.product(decl, { type: "scene" });
    assert.equal(rejected.success, false);
    assert.equal(rejected.value, null);
    assert.ok(!rejected.success && rejected.errors.some((err) => err.segments.includes("parts")));
    assert.equal(emptySeen.length, 1);
    assert.ok(emptySeen[0] !== undefined);
  } finally {
    emptySession.database.close();
  }

  // 3. Cold + repeat + partial + impossible host.assemble proofs with real session `request.run` context
  //    (zero casts, proving cold=1, repeat=0, partial retains usable model beside error, impossible returns null).
  for (const mode of ["ok", "partial", "impossible"] as const) {
    assembleCalls.length = 0;
    const directSeen: (IAutoMovieCompilerModelProvider.IHost | undefined)[] = [];
    const host: IAutoMovieCompilerModelProvider.IHost = makeHost(mode);
    const gen: IAutoMovieCompilerGenerator = makeTypedGenerator(
      directSeen,
      fixtureModel,
    );
    const session: ISession = createSession({}, productionServices);
    try {
      assert.ok(session.database.submit("", [decl]).success);
      const view = gen.install(session.database.scopeRegistry(""), host)(
        session.open(""),
      );
      const cold = view.product(decl, { type: "scene" });
      const repeat = view.product(decl, { type: "scene" });
      assert.deepEqual(directSeen, [host]);
      assert.deepEqual(assembleCalls, [decl.id]);
      assert.deepEqual(repeat, cold);
      if (mode === "ok") {
        assert.equal(cold.success, true);
        if (cold.success) assert.equal(cold.value.id, decl.id);
      } else if (mode === "partial") {
        assert.equal(cold.success, false);
        assert.equal(cold.value?.id, decl.id);
        assert.ok(!cold.success && cold.errors.length === 1);
      } else {
        assert.equal(cold.success, false);
        assert.equal(cold.value, null);
        assert.ok(!cold.success && cold.errors.length === 1);
      }
    } finally {
      session.database.close();
    }
  }
});

test("invalid symbol part-model update preserves prior revision and usable retained model with admission error until repaired", (): void => {
  const leafModel = (id: string, tipX: number): IAutoMoviePartModel => ({
    type: "part-model",
    id,
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          weight: { type: "measured", kg: 1 },
        },
        ports: {
          tip: { frame: { xyz: [tipX, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      },
    },
  });
  const model: IAutoMoviePartModel = leafModel("instrument", 0.05);
  const custom: IAutoMoviePartModel = leafModel("instrument-custom", 0.08);
  const broken: IAutoMoviePartModel = {
    type: "part-model",
    id: model.id,
    root: {
      part: {
        type: "assembly",
        base: "missingBase",
        uses: {},
        joins: {},
      },
    },
  };
  const request = { ports: ["tip"], controls: [] } as const;

  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const parts = compiler.parts;
    const replaced = parts.replace([model, custom]);
    assert.ok(replaced.success);
    const rev1: number = replaced.value;
    assert.equal(rev1, 1);

    // Invalid symbol update preserves prior revision while surfacing the admission error.
    const badUpdate = parts.update({
      ...broken,
      root: Object.assign({}, broken.root, { extra: Symbol("invalid") }),
    });
    assert.equal(badUpdate.success, false);
    assert.equal(badUpdate.value, rev1);
    assert.ok(badUpdate.errors.some(({ kind }) => kind === "unsupported"));

    // Reading the retained model returns its usable prior reader at rev1 WITH the admission error,
    // while the unaffected custom sibling stays clean (`success: true`).
    const preserved = parts.prepare(model.id, request);
    assert.equal(preserved.success, false);
    assert.ok(preserved.value !== null);
    assert.equal(preserved.value.revision, rev1);
    assert.ok(preserved.errors.some(({ kind }) => kind === "unsupported"));
    try {
      const pose = preserved.value.pose({});
      assert.ok(pose.success);
      assert.equal(pose.value.ports.tip?.xyz[0], 0.05);
    } finally {
      preserved.value.close();
    }

    const cleanCustom = parts.prepare(custom.id, request);
    assert.ok(cleanCustom.success);
    try {
      const pose = cleanCustom.value.pose({});
      assert.ok(pose.success);
      assert.equal(pose.value.ports.tip?.xyz[0], 0.08);
    } finally {
      cleanCustom.value.close();
    }

    // Plain data update with missingBase advances revision and reports missingBase on prepare.
    const brokenUpdate = parts.update(broken);
    assert.ok(brokenUpdate.success);
    const brokenRevision: number = brokenUpdate.value;
    assert.equal(brokenRevision, rev1 + 1);
    const missingBase = parts.prepare(model.id, request);
    missingBase.value?.close();
    assert.equal(missingBase.success, false);
    assert.ok(missingBase.errors.some(({ value }) => value === "missingBase"));

    // Clean repair advances revision above brokenRevision and updates model without altering custom sibling.
    const repairedUpdate = parts.update(leafModel(model.id, 0.07));
    assert.ok(repairedUpdate.success);
    assert.ok(repairedUpdate.value > brokenRevision && brokenRevision > rev1);
    const repairedReader = parts.prepare(model.id, request);
    const customAfter = parts.prepare(custom.id, request);
    assert.ok(repairedReader.success && customAfter.success);
    try {
      const rPose = repairedReader.value.pose({});
      const cPose = customAfter.value.pose({});
      assert.ok(rPose.success && cPose.success);
      assert.equal(rPose.value.ports.tip?.xyz[0], 0.07);
      assert.equal(cPose.value.ports.tip?.xyz[0], 0.08);
    } finally {
      repairedReader.value.close();
      customAfter.value.close();
    }
  } finally {
    compiler.close();
  }
});

test("Evaluate key ownership and storage tradeoffs before changing record reuse", (): void => {
  // 1. Lazy digest memo on IMember: N / 2N repeated `member.digest()` calls compute once per member
  //    while editing a field invalidates to a fresh digest and closing releases all state.
  for (const repeats of [8, 16]) {
    const session: ISession = createSession({}, productionServices);
    try {
      const m1: IAutoMovieModelDeclaration = { ...box(), id: "box-memo" };
      assert.ok(session.database.submit("", [m1]).success);
      const member = session.database.snapshot("")!.collections.get(collectionKey("model"))!.members.get("box-memo")!;
      assert.equal(member.digest, undefined);

      let fieldIterCount: number = 0;
      const origFields = member.fields;
      const trackedFields = new Proxy(origFields, {
        get(target, prop) {
          if (prop === Symbol.iterator) {
            return () => {
              ++fieldIterCount;
              return target[Symbol.iterator]();
            };
          }
          const value = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      Object.defineProperty(member, "fields", { value: trackedFields });

      const digests: string[] = [];
      for (let i = 0; i < repeats; ++i) {
        const r = session.open("").run({}, (ctx) => {
          const d = ctx.member("model", "box-memo")?.digest?.() ?? "";
          return { success: true, value: d };
        });
        assert.ok(r.success);
        digests.push(r.value);
      }
      // Exactly ONE full field walk across all N / 2N calls, and every digest matches.
      assert.equal(fieldIterCount, 1);
      assert.ok(digests.every((d) => d === digests[0] && /^sha256:[0-9a-f]{64}$/u.test(d)));

      // Editing the declaration allocates a fresh IMember and yields a new digest.
      const m2: IAutoMovieModelDeclaration = {
        ...m1,
        name: "Renamed box",
      };
      assert.ok(session.database.submit("", { update: [m2] }).success);
      const afterEdit = session.open("").run({}, (ctx) => ({
        success: true,
        value: ctx.member("model", "box-memo")?.digest?.() ?? "",
      }));
      assert.ok(afterEdit.success);
      assert.notEqual(afterEdit.value, digests[0]);

      // 2. offerFamilies keeps enumerable own properties on views (rejecting prototype-getter migration).
      const view = session.open("");
      for (const family of ["model", "parts", "environment", "motion", "staging", "film"] as const) {
        assert.ok(Object.prototype.propertyIsEnumerable.call(view, family));
      }

      // 3. AutoMovieCompiler.encode preserves exact canonical bytes and returns detached buffer copies.
      const sample = { k: "v", nums: new Float32Array([1.5, -0]) };
      const encoded1 = AutoMovieCompiler.encode(sample);
      const encoded2 = AutoMovieCompiler.encode(sample);
      assert.deepEqual([...encoded1], [...encoded2]);
      assert.notEqual(encoded1.buffer, encoded2.buffer);
      assert.equal(encoded1.byteOffset, 0);
      assert.equal(encoded1.byteLength, encoded1.buffer.byteLength);
      encoded1[0] ^= 0xff;
      assert.notEqual(encoded1[0], encoded2[0]);

      // 4. OP-A & OP-C (#8216): kept continuation parts enter `store.kept`/`store.partDigests`,
      //    and `store.isEdited` gates `keepOwned` so warm/unedited requests perform zero full-record
      //    ownership scans without maintaining a per-edge reverse index.
      const ballStaging = stillBall("ball-8216");
      assert.ok(session.database.submit("", [m1, ballStaging]).success);
      const firstCompiled = session.open("").staging.compile({ staging: ballStaging.id });
      assert.ok(firstCompiled.success);
      assert.equal(session.database.store.isEdited, false);
      const keptBeforeCont = session.database.store.kept.size;
      assert.ok(keptBeforeCont > 0);
      const contCompiled = session.open("").staging.compile({
        staging: ballStaging.id,
        continues: { motion: firstCompiled.value.motion, second: 0.5 },
      });
      assert.ok(contCompiled.success);
      assert.equal(session.database.store.isEdited, false);
      // Unedited continuation & repeat reads never flip `store.isEdited` back on; an edit flips it
      // once and clears it on the next request end.
      assert.ok(session.database.submit("", { update: [{ ...m1, name: "Edited box" }] }).success);
      assert.equal(session.database.store.isEdited, true);
      const afterEditRead = session.open("").staging.compile({ staging: ballStaging.id });
      assert.ok(afterEditRead.success);
      assert.equal(session.database.store.isEdited, false);
    } finally {
      session.database.close();
    }
  }
});

test("Avoid disposable factory closures for stateless motion installation", (): void => {
  for (const count of [8, 16]) {
    const families = Array.from({ length: count }, () => AutoMovieCompiler.statelessMotion());
    for (let i = 0; i < count; ++i) {
      const motion = families[i]!;
      assert.ok(Object.isFrozen(motion));
      assert.ok(Object.isFrozen(motion.audit));
      assert.ok(Object.isFrozen(motion.audit.inspection));
      assert.ok(Object.isFrozen(motion.physics));
      assert.equal(typeof motion.audit.inspection.continuity, "function");
      // No shared module store: each stateless call builds its own isolated frozen family object.
      if (i > 0) assert.notEqual(motion, families[0]);
    }
    // Session lazy registration stays intact alongside the direct stateless path.
    const session: ISession = createSession({}, productionServices);
    try {
      const m1 = session.open("").motion;
      const m2 = session.open("").motion;
      assert.ok(Object.isFrozen(m1));
      assert.equal(m1, m2);
      assert.equal(typeof m1.audit.inspection.continuity, "function");
    } finally {
      session.database.close();
    }
  }
});

test("AST-UT-09 · Freeze only the held camera placement and count the active stations (#8565)", (): void => {
  const stillRot = { x: 0, y: 0, z: 0, w: 1 } as const;
  const makeShot = (solve: IAutoMovieShot["solve"], lastX: number = 3): IAutoMovieShot => {
    const baseEntry = stillFilm(100, 0).entries[0]!;
    assert.equal(baseEntry.type, "play");
    assert.ok(typeof baseEntry.shot !== "string" && baseEntry.shot.type === "shot");
    return {
      ...baseEntry.shot,
      placement: {
        type: "keys",
        keys: [
          { seconds: 0, placement: { type: "fixed", frame: { position: { x: 0, y: 0, z: 4 }, rotation: stillRot } } },
          { seconds: 1, placement: { type: "fixed", frame: { position: { x: 1, y: 0, z: 4 }, rotation: stillRot } } },
          { seconds: 2, placement: { type: "fixed", frame: { position: { x: lastX, y: 0, z: 4 }, rotation: stillRot } } },
        ],
      },
      solve,
    };
  };

  const readTimes = [1.5, 0.5, 1, 1.5] as const;
  const runCase = (solve: IAutoMovieShot["solve"], lastX: number, observeOn: boolean) => {
    const events: string[] = [];
    using compiler = new AutoMovieCompiler(
      observeOn
        ? {
            observe({ type, name }) {
              if (type === "service" || type === "execute") events.push(`${type}:${name}`);
            },
          }
        : undefined,
    );
    const shot = makeShot(solve, lastX);
    const displayed = compiler.film.display(shot);
    assert.ok(displayed.success, JSON.stringify(displayed.success ? null : displayed.errors));
    assert.deepEqual(displayed.warnings ?? [], []);
    const afterDisplay = events.length;
    const reads = readTimes.map((t) => {
      const sample = displayed.value.read(t);
      assert.ok(sample.success, JSON.stringify(sample.success ? null : sample.errors));
      assert.deepEqual(sample.warnings ?? [], []);
      return {
        shotSecond: sample.value.shotSecond,
        x: sample.value.camera.position.x,
        y: sample.value.camera.position.y,
        z: sample.value.camera.position.z,
        exposure: sample.value.exposure,
        projection: sample.value.projection,
      };
    });
    return {
      reads,
      displayEvents: events.slice(0, afterDisplay),
      readEvents: events.slice(afterDisplay),
    };
  };

  const held = runCase({ type: "hold", seconds: 1 }, 3, true);
  const tracked = runCase({ type: "track" }, 3, true);
  const heldPlain = runCase({ type: "hold", seconds: 1 }, 3, false);
  const trackedPlain = runCase({ type: "track" }, 3, false);

  assert.deepEqual(held.reads, heldPlain.reads);
  assert.deepEqual(tracked.reads, trackedPlain.reads);

  // Hold freezes at x = 1 across 1.5, 0.5, 1, 1.5 s while keeping shotSecond running.
  assert.deepEqual(held.reads.map((r) => r.shotSecond), [...readTimes]);
  assert.deepEqual(tracked.reads.map((r) => r.shotSecond), [...readTimes]);
  for (const r of held.reads) {
    assert.ok(nclose(r.x, 1, 1e-9));
    assert.ok(nclose(r.y, 0, 1e-9));
    assert.ok(nclose(r.z, 4, 1e-9));
  }
  // Track interpolates linearly: 2, 0.5, 1, 2 m.
  const expectedTrackX = [2, 0.5, 1, 2] as const;
  for (let i = 0; i < readTimes.length; ++i) {
    assert.ok(nclose(tracked.reads[i]!.x, expectedTrackX[i]!, 1e-9));
    assert.deepEqual(held.reads[i]!.projection, tracked.reads[i]!.projection);
    assert.equal(held.reads[i]!.exposure, tracked.reads[i]!.exposure);
  }
  // Zero camera/film re-evaluations during reads on either mode.
  assert.deepEqual(held.readEvents, []);
  assert.deepEqual(tracked.readEvents, []);

  // Perturb ONLY the last station (x = 3 -> 5): hold stays x = 1; track shifts +1 at 1.5 s while 0.5 and 1 s stay fixed.
  const heldPerturbed = runCase({ type: "hold", seconds: 1 }, 5, true);
  const trackedPerturbed = runCase({ type: "track" }, 5, true);
  assert.deepEqual(heldPerturbed.reads, held.reads);
  assert.ok(nclose(trackedPerturbed.reads[0]!.x, 3, 1e-9));
  assert.ok(nclose(trackedPerturbed.reads[1]!.x, 0.5, 1e-9));
  assert.ok(nclose(trackedPerturbed.reads[2]!.x, 1, 1e-9));
  assert.ok(nclose(trackedPerturbed.reads[3]!.x, 3, 1e-9));
});
