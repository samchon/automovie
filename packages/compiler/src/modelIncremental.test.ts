import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieColor,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerSharedStore,
  IAutoMovieConstructionLoft,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartPose,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";
import { createDatabase } from "./internal/records/createDatabase";
import { freezePlain } from "./internal/records/freezePlain";
import { collectionKey } from "./internal/records/inputs/collectionKey";
import { rootKey } from "./internal/records/inputs/rootKey";
import { createSession } from "./internal/session/createSession";
import { productionServices } from "./internal/session/productionServices";
import { box } from "./internal/test/box";
import { read } from "./internal/test/read";
import { rigBindings } from "./internal/test/rigBindings";
import { SALOON, cubeModel, saloonModel, saloonRooms } from "./internal/test/saloonRooms";
import { sequence } from "./internal/test/sequence";
import { AutoMovieCompilerRecording } from "./services/AutoMovieCompilerRecording";
import { AutoMovieCompilerRigReading } from "./services/AutoMovieCompilerRigReading";

function countGetter<T extends object>(
  target: T,
  property: keyof T,
): { readonly count: () => number; readonly reset: () => void } {
  const descriptor = Object.getOwnPropertyDescriptor(target, property);
  assert.ok(descriptor?.get, `Expected getter on ${String(property)}`);
  const original = descriptor.get;
  let calls: number = 0;
  Object.defineProperty(target, property, {
    configurable: true,
    enumerable: descriptor.enumerable ?? true,
    get() {
      ++calls;
      return original.call(this);
    },
  });
  return {
    count: () => calls,
    reset: () => {
      calls = 0;
    },
  };
}

function paintMaterial(
  color: IAutoMovieColor,
  roughness: number,
): IAutoMovieMaterial {
  return {
    id: "paint",
    name: "Painted finish",
    baseColor: color,
    metallic: 0,
    roughness,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
  };
}

function paintedModel(
  width: number,
  color: IAutoMovieColor,
  roughness: number,
): IAutoMovieModelDeclaration {
  return {
    ...box(width),
    id: "painted",
    name: "Painted Box",
    physics: { material: "wood" },
    materials: [paintMaterial(color, roughness)],
    parts: [
      {
        id: "body",
        mass: 2,
        material: "paint",
        shape: { type: "box", width, height: 2, depth: 3 },
      },
    ],
  };
}

function framePort(x: number, y: number): IAutoMoviePartPort {
  return { frame: { xyz: [x, y, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" };
}

/** A wheel whose port `rim` lies one radius above its `hub`. */
function wheelPart(radius: number): IAutoMoviePartModel {
  return {
    type: "part-model",
    id: "wheel",
    root: {
      draw: { family: "wheel", units: { radius: "m" }, fixed: { radius } },
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: { dimension: "radius" } },
              { y: 0.1, outer: { dimension: "radius" } },
            ],
          },
          weight: { type: "measured", kg: 3 },
        },
        ports: {
          hub: framePort(0, 0),
          rim: {
            frame: { xyz: [0, { dimension: "radius" }, 0], xyzw: [0, 0, 0, 1] },
            accepts: "both",
          },
        },
      },
    },
  };
}

/**
 * A deck on two wheels with a tray that slides up from it. Its port `grip` belongs to the deck or
 * to the tray, 0.1 m above the hubs in both cases while the tray rests.
 */
function cartPart(id: string, width: number, grip: "deck" | "tray" = "deck"): IAutoMoviePartModel {
  const wheel = { part: { type: "reference", target: "part-model", id: "wheel" } } as const;
  const block = (size: number, ports: Readonly<Record<string, IAutoMoviePartPort>>): IAutoMoviePartUse => ({
    part: {
      type: "leaf",
      element: {
        shape: { type: "box", width: size, height: 0.1, depth: 0.5 },
        weight: { type: "density", kgPerM3: 500 },
      },
      ports,
    },
  });
  const turns = (side: "left" | "right") =>
    ({
      type: "hinge",
      from: { use: "deck", name: side },
      to: { use: side, name: "hub" },
      range: "endless",
    }) as const;
  return {
    type: "part-model",
    id,
    root: {
      part: {
        type: "assembly",
        base: "deck",
        uses: {
          deck: block(width, {
            left: framePort(-width / 2, 0),
            right: framePort(width / 2, 0),
            grip: framePort(0, 0.1),
          }),
          left: wheel,
          right: wheel,
          tray: block(0.2, { grip: framePort(0, 0) }),
        },
        joins: {
          left: turns("left"),
          right: turns("right"),
          lift: {
            type: "slide",
            from: { use: "deck", name: "grip" },
            to: { use: "tray", name: "grip" },
            range: [0, 1],
          },
        },
        ports: { grip: { use: grip, name: "grip" }, rim: { use: "left", name: "rim" } },
        controls: { tray: { joint: "lift" } },
      },
    },
  };
}

/** A round bar 0.1 m high, drawn as a loft whose end `join` can be sewn to another bar. */
function barPart(id: string, end: "first" | "last", top: number = 0.05): IAutoMoviePartModel {
  type Section = IAutoMovieConstructionLoft["loops"][number]["sections"][number];
  const ring = (station: number, radius: number): Section => ({
    station,
    outline: [
      { point: [radius, 0], mark: "east" },
      { point: [0, radius], mark: "north" },
      { point: [-radius, 0], mark: "west" },
      { point: [0, -radius], mark: "south" },
    ],
  });
  const profile: IAutoMovieConstructionLoft = {
    type: "loft",
    name: id,
    axis: { type: "level", origin: null },
    loops: [{ name: "outer", sections: [ring(0, 0.05), ring(0.1, top)] }],
  };
  return {
    type: "part-model",
    id,
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "tube", stations: [{ y: 0, outer: 0.05 }, { y: 0.1, outer: 0.05 }] },
          material: "steel",
          weight: { type: "measured", kg: 1 },
        },
        ports: { bottom: framePort(0, 0), top: framePort(0, 0.1) },
        drawing: profile,
        boundaries: {
          join: {
            feature: "drawing",
            profile,
            loop: "outer",
            end,
            strip: 0,
            cap: "remove",
            material: "steel",
            uv: "continuous",
          },
        },
      },
    },
  };
}

/** A lower bar alone, or with an upper bar on it that a tangent seam sews to it. */
function postPart(sewn: boolean): IAutoMoviePartModel {
  const bar = (id: string): IAutoMoviePartUse => ({
    part: { type: "reference", target: "part-model", id },
    detail: "high",
  });
  return {
    type: "part-model",
    id: "post",
    root: {
      part: {
        type: "assembly",
        base: "lower",
        uses: { lower: bar("lower"), ...(sewn && { upper: bar("upper") }) },
        joins: sewn
          ? {
              stack: {
                type: "fixed",
                from: { use: "lower", name: "top" },
                to: { use: "upper", name: "bottom" },
              },
            }
          : {},
        ...(sewn && {
          seams: [
            {
              a: { use: "lower", name: "join" },
              b: { use: "upper", name: "join" },
              policy: { continuity: "G1", distance: 0, angle: 1 },
            },
          ],
        }),
      },
    },
  };
}

describe("compiler.model incremental compilation and cache guards", (): void => {
  test.each([8, 16])("editing one of %i named models leaves the first unrelated extent read local", (count) => {
    const events: string[] = [];
    const session = createSession({ observe({ type }) { events.push(type); } }, productionServices);
    const db = session.database;
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    try {
      const models = Array.from({ length: count }, (_, i) => ({ ...box(i + 1), id: "id" + i }));
      assert.ok(db.submit("", models).success);
      const view = session.open("");
      const extent = (id: string) => view.model.product(id, { type: "restExtent" });
      const initial = models.map(({ id }) => extent(id));
      assert.ok(initial.every((result) => result.success));
      const { records } = db.store;
      const retained = records.size;
      assert.ok(retained >= count);
      let visits = 0;
      let lookups = 0;
      const get = records.get.bind(records);
      Object.defineProperty(records, "get", { value(key: string) { ++lookups; return get(key); } });
      for (const method of ["entries", "keys", "values", Symbol.iterator] as const) {
        const iterate = records[method].bind(records);
        Object.defineProperty(records, method, { *value() {
          for (const item of iterate()) {
            ++visits;
            yield item;
          }
        } });
      }
      const resized = { ...box(1000), id: "id0" };
      assert.ok(fresh.replace([resized, ...models.slice(1)]).success);
      events.length = 0;
      assert.ok(db.submit("", { update: [resized] }).success);
      for (let i = 0; i < 2; ++i) {
        const sibling = extent("id1");
        assert.deepEqual(sibling, initial[1]);
        assert.deepEqual(sibling, fresh.model.product("id1", { type: "restExtent" }));
        assert.deepEqual(events.splice(0), ["reuse"]);
        assert.equal(visits, 0, JSON.stringify({ count, retained, visits, lookups }));
        assert.ok(lookups <= 6, JSON.stringify({ count, retained, visits, lookups }));
        lookups = 0;
      }
      const changed = extent("id0");
      assert.ok(changed.success);
      assert.notDeepEqual(changed, initial[0]);
      assert.deepEqual(changed, fresh.model.product("id0", { type: "restExtent" }));
      assert.ok(events.filter((type) => type === "execute").length <= 6, JSON.stringify(events));
      assert.ok(events.filter((type) => type === "verify").length <= 2, JSON.stringify(events));
      assert.equal(visits, 0);

      events.length = 0;
      assert.equal(db.submit("", { update: [{ ...resized }] }).value, false);
      assert.deepEqual(extent("id0"), changed);
      assert.deepEqual(events.splice(0), ["reuse"]);
      assert.equal(visits, 0);
      const pin = session.pin("");
      try {
        assert.ok(db.submit("", { remove: [{ type: "model", id: "id0" }] }).success);
        assert.ok(fresh.replace(models.slice(1)).success);
        assert.deepEqual(extent("id0"), fresh.model.product("id0", { type: "restExtent" }));
        assert.deepEqual(pin.model.product("id0", { type: "restExtent" }), changed);
        assert.ok(db.submit("", [...models].reverse()).success);
        assert.deepEqual(extent("id0"), initial[0]);
        assert.deepEqual(extent("id1"), initial[1]);
        assert.deepEqual(pin.model.product("id0", { type: "restExtent" }), changed);
      } finally {
        pin.release();
      }
    } finally {
      db.close();
    }
  });

  test("defers top-level field and root digests on cold compile and sibling edits without redundant work", (): void => {
    const executed: string[] = [];
    const verified: string[] = [];
    const session = createSession(
      {
        observe(event) {
          if (event.type === "execute") executed.push(event.name);
          if (event.type === "verify") verified.push(event.name);
        },
      },
      productionServices,
    );
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    try {
      const initial: IAutoMovieModelDeclaration = {
        ...box(2),
        id: "rack",
        parts: Array.from({ length: 16 }, (_, i) => ({
          id: `shelf-${i}`,
          shape: { type: "box", width: i === 0 ? 2 : 1, height: 0.2, depth: 1 },
        })),
      };
      assert.ok(session.database.submit("", [initial]).success);
      assert.ok(fresh.replace([initial]).success);

      const forest = session.database.snapshot("")!;
      const root = forest.roots.get(rootKey(forest.kinds, initial))!;
      const partsField = forest.collections
        .get(collectionKey("model"))!
        .members.get("rack")!
        .fields.get("parts")!;
      const rootContentCounter = countGetter(root, "content");
      const partsDigestCounter = countGetter(partsField, "digest");

      const view = session.open("");
      const extent1 = view.model.product("rack", { type: "restExtent" });
      const solids1 = view.model.product("rack", { type: "solids" });
      const dims1 = view.model.product("rack", { type: "dimensions" });
      assert.ok(extent1.success && solids1.success && dims1.success);
      assert.deepEqual(extent1, fresh.model.product("rack", { type: "restExtent" }));
      assert.deepEqual(solids1, fresh.model.product("rack", { type: "solids" }));
      assert.deepEqual(dims1, fresh.model.product("rack", { type: "dimensions" }));

      // Cold compile and top-level field edge recording must not eagerly SHA-256 `parts` or `root.content`.
      assert.equal(partsDigestCounter.count(), 0);
      assert.equal(rootContentCounter.count(), 0);

      const takeExecuted = (): string[] => executed.splice(0);
      const takeVerified = (): string[] => verified.splice(0);

      // Volatile sibling edit validates high-durability model queries in O(1) with zero verify or execute.
      takeExecuted();
      takeVerified();
      assert.ok(session.database.submit("", { add: [sequence("shot-a")] }).success);
      assert.deepEqual(view.model.product("rack", { type: "restExtent" }), extent1);
      assert.deepEqual(view.model.product("rack", { type: "solids" }), solids1);
      assert.deepEqual(view.model.product("rack", { type: "dimensions" }), dims1);
      assert.deepEqual(takeExecuted(), []);
      assert.deepEqual(takeVerified(), []);
      assert.equal(partsDigestCounter.count(), 0);
      assert.equal(rootContentCounter.count(), 0);

      // Sibling model edit keeps `rack` reused via `field === read.field` pointer identity with 0 hashes.
      const sibling: IAutoMovieModelDeclaration = { ...box(5), id: "sibling" };
      assert.ok(session.database.submit("", { add: [sibling] }).success);
      assert.ok(fresh.add(sibling).success);
      takeExecuted();
      assert.deepEqual(view.model.product("rack", { type: "restExtent" }), extent1);
      assert.deepEqual(view.model.product("rack", { type: "dimensions" }), dims1);
      assert.deepEqual(takeExecuted(), []);
      assert.equal(partsDigestCounter.count(), 0);
      assert.equal(rootContentCounter.count(), 0);

      // Negative control: editing `rack`'s part width invalidates and matches fresh `capacity: 0` parity.
      const resized: IAutoMovieModelDeclaration = {
        ...initial,
        parts: [
          { id: "shelf-0", shape: { type: "box", width: 6, height: 0.2, depth: 1 } },
          ...initial.parts.slice(1),
        ],
      };
      assert.ok(session.database.submit("", { update: [resized] }).success);
      assert.ok(fresh.update(resized).success);
      takeExecuted();
      const extent2 = view.model.product("rack", { type: "restExtent" });
      assert.ok(extent2.success);
      assert.notDeepEqual(extent2, extent1);
      assert.deepEqual(extent2, fresh.model.product("rack", { type: "restExtent" }));
      const ranOnEdit: readonly string[] = takeExecuted();
      assert.ok(ranOnEdit.includes("model.bind"));
      assert.ok(ranOnEdit.includes("model.assembly"));
      assert.ok(partsDigestCounter.count() >= 1);
    } finally {
      session.database.close();
      fresh.close();
    }
  });

  test("reuses matching base and overlay roots for repeated inline models without re-snapshotting or hashing", (): void => {
    const executed: string[] = [];
    const verified: string[] = [];
    const session = createSession(
      {
        observe(event) {
          if (event.type === "execute") executed.push(event.name);
          if (event.type === "verify") verified.push(event.name);
        },
      },
      productionServices,
    );
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    try {
      const baseModel: IAutoMovieModelDeclaration = box(3);
      assert.ok(session.database.submit("", [baseModel]).success);
      assert.ok(fresh.replace([baseModel]).success);

      const baseForest = session.database.snapshot("")!;
      const baseRoot = baseForest.roots.get(rootKey(baseForest.kinds, baseModel))!;
      const baseContentCounter = countGetter(baseRoot, "content");
      const view = session.open("");

      // Inline model structurally equal to base root skips overlay creation and never hashes `baseRoot.content`.
      const expectedBase = fresh.model.product(box(3), { type: "restExtent" });
      assert.ok(expectedBase.success);
      assert.deepEqual(view.model.product(box(3), { type: "restExtent" }), expectedBase);
      assert.equal(baseForest.overlays.size, 0);
      assert.equal(baseContentCounter.count(), 0);

      executed.length = 0;
      verified.length = 0;
      assert.deepEqual(view.model.product(box(3), { type: "restExtent" }), expectedBase);
      assert.equal(baseForest.overlays.size, 0);
      assert.equal(baseContentCounter.count(), 0);
      assert.deepEqual(executed, []);
      assert.deepEqual(verified, []);

      // Distinct inline model absent from base creates one overlay forest and reuses that exact stamp & IRoot.
      const makeInline = (width: number, line?: number): IAutoMovieModelDeclaration => ({
        ...box(width),
        id: "inline-only",
        ...(line === undefined
          ? {}
          : { location: { file: "inline.ts", line, column: 1 } }),
      });
      const expectedInline = fresh.model.product(makeInline(4), { type: "restExtent" });
      const expectedInlineDims = fresh.model.product(makeInline(4), { type: "dimensions" });
      assert.ok(expectedInline.success && expectedInlineDims.success);

      assert.deepEqual(view.model.product(makeInline(4), { type: "restExtent" }), expectedInline);
      assert.equal(baseForest.overlays.size, 1);
      const [firstOverlay] = [...baseForest.overlays.values()];
      const inlineKey = rootKey(baseForest.kinds, makeInline(4));
      const firstInlineRoot = firstOverlay!.roots.get(inlineKey)!;
      assert.ok(firstInlineRoot !== undefined);

      // Consecutive inline queries with fresh equal objects keep the exact overlay forest & IRoot identity.
      executed.length = 0;
      verified.length = 0;
      assert.deepEqual(view.model.product(makeInline(4), { type: "dimensions" }), expectedInlineDims);
      assert.equal(baseForest.overlays.size, 1);
      const [secondOverlay] = [...baseForest.overlays.values()];
      assert.equal(secondOverlay, firstOverlay);
      assert.equal(secondOverlay!.stamp, firstOverlay!.stamp);
      assert.equal(secondOverlay!.roots.get(inlineKey), firstInlineRoot);

      executed.length = 0;
      verified.length = 0;
      assert.deepEqual(view.model.product(makeInline(4), { type: "restExtent" }), expectedInline);
      assert.deepEqual(executed, []);
      assert.deepEqual(verified, []);
      assert.equal([...baseForest.overlays.values()][0], firstOverlay);

      // Negative control 1: changed dimension misses `matchLocalRoot` and produces updated extent.
      const expectedWide = fresh.model.product(makeInline(7), { type: "restExtent" });
      assert.ok(expectedWide.success);
      const wide = view.model.product(makeInline(7), { type: "restExtent" });
      assert.deepEqual(wide, expectedWide);
      assert.notDeepEqual(wide, expectedInline);
      assert.notEqual([...baseForest.overlays.values()][0], firstOverlay);

      // Negative control 2: changed source `location` misses `matchLocalRoot` and snapshots a fresh root.
      assert.ok(view.model.product(makeInline(7, 10), { type: "restExtent" }).success);
      const locOverlay1 = [...baseForest.overlays.values()][0]!;
      assert.ok(view.model.product(makeInline(7, 25), { type: "restExtent" }).success);
      const locOverlay2 = [...baseForest.overlays.values()][0]!;
      assert.notEqual(locOverlay2, locOverlay1);
    } finally {
      session.database.close();
      fresh.close();
    }
  });

  test("caches context.digest and context.size on kept answers with exact canonical parity", (): void => {
    const db = createDatabase({});
    try {
      const makeMesh = db.register<
        number,
        { readonly vertices: Float32Array; readonly count: number },
        never
      >({
        name: "mesh.kept",
        execute: (_context, { input }) => ({
          success: true,
          value: {
            vertices: new Float32Array(
              Array.from({ length: 64 }, (_, i) => input + i * 0.25),
            ),
            count: 64,
          },
        }),
      });
      let keptRef: object | undefined;
      const probe = db.register<
        number,
        {
          readonly digest1: string;
          readonly digest2: string;
          readonly size1: number;
          readonly size2: number;
        },
        never
      >({
        name: "mesh.probe",
        execute: (context, { input }) => {
          const mesh = makeMesh(context, { input });
          assert.ok(mesh.success);
          keptRef = mesh.value;
          return {
            success: true,
            value: {
              digest1: context.digest(mesh.value),
              digest2: context.digest(mesh.value),
              size1: context.size(mesh.value),
              size2: context.size(mesh.value),
            },
          };
        },
      });

      const first = read(db, (context) => probe(context, { input: 3 }));
      assert.ok(first.success && keptRef !== undefined);
      assert.equal(first.value.digest1, AutoMovieGeometryPlainContentOperations.digestPlainContent(keptRef));
      assert.equal(first.value.digest2, first.value.digest1);
      assert.equal(first.value.size1, AutoMovieGeometryPlainContentOperations.encodePlainContent(keptRef).bytes.length);
      assert.equal(first.value.size2, first.value.size1);

      // Verify `context.digest` and `context.size` read the cached `IKept` getters directly.
      const kept = db.store.kept.get(keptRef)!;
      assert.ok(kept !== undefined);
      const digestGetter = countGetter(kept, "contentDigest");
      const sizeGetter = countGetter(kept, "encodedSize");
      const inspectAgain = db.register<
        number,
        { readonly digest: string; readonly size: number },
        never
      >({
        name: "mesh.probeAgain",
        execute: (context, { input }) => {
          const mesh = makeMesh(context, { input });
          assert.ok(mesh.success);
          return {
            success: true,
            value: {
              digest: context.digest(mesh.value),
              size: context.size(mesh.value),
            },
          };
        },
      });
      const second = read(db, (context) => inspectAgain(context, { input: 3 }));
      assert.ok(second.success);
      assert.equal(second.value.digest, first.value.digest1);
      assert.equal(second.value.size, first.value.size1);
      assert.equal(digestGetter.count(), 1);
      assert.equal(sizeGetter.count(), 1);
    } finally {
      db.close();
    }
  });

  test("shares nested prototype sub-model form and assembly across multiple parents and preserves reuse on sibling parent edits", (): void => {
    const executes: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executes.push(event.name);
      },
    });
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    const wheel: IAutoMovieModelDeclaration = {
      type: "model",
      id: "wheel",
      name: "Wheel",
      draw: { family: "wheel", units: {} },
      physics: null,
      parts: [
        {
          id: "rim",
          shape: { type: "cylinder", radius: 0.35, height: 0.2 },
        },
      ],
    };
    const makeCart = (id: string, chassisWidth: number): IAutoMovieModelDeclaration => ({
      type: "model",
      id,
      name: id,
      draw: { family: "cart", units: {} },
      physics: null,
      parts: [
        {
          id: "chassis",
          shape: { type: "box", width: chassisWidth, height: 0.3, depth: 1.5 },
        },
        {
          id: "left-wheel",
          shape: {
            type: "assembly",
            model: { type: "reference", target: "model", id: "wheel" },
          },
        },
        {
          id: "right-wheel",
          shape: {
            type: "assembly",
            model: { type: "reference", target: "model", id: "wheel" },
          },
        },
      ],
    });
    try {
      const cartA = makeCart("cart-a", 1.2);
      const cartB = makeCart("cart-b", 1.6);
      assert.ok(compiler.replace([wheel, cartA, cartB]).success);
      assert.ok(fresh.replace([wheel, cartA, cartB]).success);

      executes.length = 0;
      const extentA = compiler.model.product("cart-a", { type: "restExtent" });
      const extentB = compiler.model.product("cart-b", { type: "restExtent" });
      assert.ok(extentA.success && extentB.success);
      assert.deepEqual(extentA, fresh.model.product("cart-a", { type: "restExtent" }));
      assert.deepEqual(extentB, fresh.model.product("cart-b", { type: "restExtent" }));

      // 3 distinct `model.form` shapes (wheel rim + cartA chassis + cartB chassis) and 3 assemblies (wheel + cartA + cartB).
      assert.equal(executes.filter((name) => name === "model.form").length, 3);
      assert.equal(executes.filter((name) => name === "model.assembly").length, 3);

      // Editing cart-b's chassis must not re-run wheel's form/assembly or touch cart-a.
      executes.length = 0;
      const cartB2 = makeCart("cart-b", 2.4);
      assert.ok(compiler.update(cartB2).success);
      assert.ok(fresh.update(cartB2).success);

      const extentB2 = compiler.model.product("cart-b", { type: "restExtent" });
      assert.ok(extentB2.success);
      assert.notDeepEqual(extentB2, extentB);
      assert.deepEqual(extentB2, fresh.model.product("cart-b", { type: "restExtent" }));
      assert.equal(executes.filter((name) => name === "model.form").length, 1);
      assert.equal(executes.filter((name) => name === "model.assembly").length, 1);

      executes.length = 0;
      assert.deepEqual(compiler.model.product("cart-a", { type: "restExtent" }), extentA);
      assert.deepEqual(executes, []);

      // Round 2 P1 #10: editing the shared `wheel` itself runs 1 new rim form and 3 assemblies across both warmed carts.
      const biggerWheel: IAutoMovieModelDeclaration = {
        ...wheel,
        parts: [{ id: "rim", shape: { type: "cylinder", radius: 1.0, height: 0.8 } }],
      };
      assert.ok(compiler.update(biggerWheel).success);
      assert.ok(fresh.update(biggerWheel).success);
      executes.splice(0);
      const extentA2 = compiler.model.product("cart-a", { type: "restExtent" });
      const extentB3 = compiler.model.product("cart-b", { type: "restExtent" });
      assert.ok(extentA2.success && extentB3.success);
      assert.deepEqual(extentA2, fresh.model.product("cart-a", { type: "restExtent" }));
      assert.deepEqual(extentB3, fresh.model.product("cart-b", { type: "restExtent" }));
      assert.notDeepEqual(extentA2, extentA);
      assert.notDeepEqual(extentB3, extentB2);
      assert.equal(executes.filter((name) => name === "model.form").length, 1);
      assert.equal(executes.filter((name) => name === "model.assembly").length, 3);

      // Repeat reads after shared wheel edit execute zero queries.
      executes.splice(0);
      assert.deepEqual(compiler.model.product("cart-a", { type: "restExtent" }), extentA2);
      assert.deepEqual(compiler.model.product("cart-b", { type: "restExtent" }), extentB3);
      assert.deepEqual(executes, []);
    } finally {
      compiler.close();
      fresh.close();
    }
  });

  test("tracks equal frame rebinding without redoing sibling work", (): void => {
    const executes: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executes.push(event.name);
      },
    });
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    /** How many models were compiled since the last call. */
    const compiled = (): number =>
      executes.splice(0).filter((name) => name === "partModel.compile").length;
    const submit = (...models: readonly IAutoMoviePartModel[]): void => {
      for (const model of models)
        for (const session of [compiler, fresh]) assert.ok(session.parts.update(model).success);
    };
    /** Read a cart at two places of its tray, alike in both sessions. */
    const look = (id: string): readonly IAutoMoviePartPose[] => {
      const [warm, cold] = [compiler, fresh].map((session) => {
        const reader = session.parts.prepare(id, { ports: ["grip", "rim"], controls: ["tray"] });
        assert.ok(reader.success, JSON.stringify(reader.success ? null : reader.errors));
        const before: number = executes.length;
        const poses = [0, 0.5].map((tray) => {
          const pose = reader.value.pose({ tray });
          assert.ok(pose.success);
          return pose.value;
        });
        // A pose moves frames alone.
        assert.equal(executes.length, before);
        reader.value.close();
        return poses;
      });
      assert.deepEqual(warm, cold);
      assert.deepEqual(
        compiler.model.product({ type: "reference", target: "part-model", id }, { type: "properties" }),
        fresh.model.product({ type: "reference", target: "part-model", id }, { type: "properties" }),
      );
      return warm!;
    };
    const height = (pose: IAutoMoviePartPose, name: string): number => pose.ports[name]!.xyz[1];
    const near = (actual: number, expected: number): void =>
      assert.ok(nclose(actual, expected, 1e-9), `${actual} against ${expected}`);
    try {
      const all: readonly IAutoMoviePartModel[] = [wheelPart(0.3), cartPart("a", 1.2), cartPart("b", 1.6)];
      for (const session of [compiler, fresh]) assert.ok(session.parts.replace(all).success);
      const a = look("a");
      const b = look("b");
      assert.equal(compiled(), 3);
      for (const [rest, moved] of [a, b]) {
        near(height(rest!, "rim"), 0.3);
        near(height(rest!, "grip"), 0.1);
        near(height(moved!, "grip"), 0.1);
      }

      // The deck of one cart is of no concern to the other cart or to the wheel.
      submit(cartPart("b", 2.4));
      look("b");
      assert.equal(compiled(), 1);
      executes.splice(0);
      assert.deepEqual(look("a"), a);
      // Warm prepare + pose + properties on untouched cart "a" do zero compile/form/drawing/appearance work.
      assert.deepEqual(
        executes.filter((name) =>
          name === "partModel.compile" ||
          name === "partModel.forms" ||
          name === "partModel.drawing" ||
          name === "partModel.appearance",
        ),
        [],
      );
      assert.equal(compiled(), 0);

      // Both frames coincide while the tray rests, and only one of them goes with it.
      submit(cartPart("a", 1.2, "tray"));
      const [rest, moved] = look("a");
      assert.equal(compiled(), 1);
      assert.deepEqual(rest, a[0]);
      near(height(moved!, "grip"), 0.6);
      // Compare against an independent latest-only session that never saw earlier revisions.
      const brandNew = new AutoMovieCompiler({ capacity: 0 });
      try {
        assert.ok(brandNew.parts.replace([wheelPart(0.3), cartPart("a", 1.2, "tray"), cartPart("b", 2.4)]).success);
        const latestReader = brandNew.parts.prepare("a", { ports: ["grip", "rim"], controls: ["tray"] });
        assert.ok(latestReader.success);
        const latestPoses = [0, 0.5].map((tray) => {
          const pose = latestReader.value.pose({ tray });
          assert.ok(pose.success);
          return pose.value;
        });
        latestReader.value.close();
        assert.deepEqual([rest, moved], latestPoses);
        assert.deepEqual(
          compiler.model.product({ type: "reference", target: "part-model", id: "a" }, { type: "properties" }),
          brandNew.model.product({ type: "reference", target: "part-model", id: "a" }, { type: "properties" }),
        );
      } finally {
        brandNew.close();
      }
      submit(cartPart("a", 1.2));
      assert.deepEqual(look("a"), a);
      assert.ok(compiled() <= 1);
      assert.deepEqual(look("b"), look("b"));
      assert.equal(compiled(), 0);

      // What the carts share reaches both of them, through one wheel.
      submit(wheelPart(0.4));
      for (const id of ["a", "b"]) near(height(look(id)[0]!, "rim"), 0.4);
      assert.equal(compiled(), 3);

      // Without its wheel a cart is refused, and it recovers with the wheel alone.
      const carts = [cartPart("a", 1.2), cartPart("b", 1.6)];
      for (const session of [compiler, fresh]) {
        assert.ok(session.parts.replace(carts).success);
        assert.ok(!session.parts.prepare("a", { ports: ["grip"], controls: [] }).success);
        assert.ok(session.parts.replace([wheelPart(0.3), ...carts]).success);
      }
      assert.deepEqual([look("a"), look("b")], [a, b]);
      const recovered = new AutoMovieCompiler({ capacity: 0 });
      try {
        assert.ok(recovered.parts.replace([wheelPart(0.3), ...carts]).success);
        for (const id of ["a", "b"]) {
          const reader = recovered.parts.prepare(id, { ports: ["grip", "rim"], controls: ["tray"] });
          assert.ok(reader.success);
          const poses = [0, 0.5].map((tray) => {
            const pose = reader.value.pose({ tray });
            assert.ok(pose.success);
            return pose.value;
          });
          reader.value.close();
          assert.deepEqual(look(id), poses);
        }
      } finally {
        recovered.close();
      }
      compiled();

      // Twice the occurrences of one model are twice the places and no more models.
      const row = (count: number): number => {
        const model: IAutoMoviePartModel = {
          type: "part-model",
          id: "row",
          root: {
            part: {
              type: "assembly",
              base: "floor",
              uses: {
                floor: { part: { type: "frame", ports: { foot: framePort(0, 0) } } },
                wheel: {
                  part: { type: "reference", target: "part-model", id: "wheel" },
                  copies: Array.from({ length: count }, (_, i) => ({
                    key: `${i}`,
                    frame: { xyz: [i, 0, 0], xyzw: [0, 0, 0, 1] },
                  })),
                },
              },
              joins: {},
            },
          },
        };
        for (const session of [compiler, fresh])
          assert.ok(session.parts.replace([...all, model]).success);
        const drawn = compiler.parts.appearance("row");
        assert.ok(drawn.success);
        assert.deepEqual(drawn, fresh.parts.appearance("row"));
        assert.deepEqual(
          drawn.value.parts.map((part) => part.transform!.translation.x),
          Array.from({ length: count }, (_, i) => i),
        );
        return compiled();
      };
      assert.deepEqual([row(4), row(8)], [1, 1]);
    } finally {
      compiler.close();
      fresh.close();
    }
  });

  test("sews and parts a seam neighbour without redoing the bar beside it", (): void => {
    const executes: string[] = [];
    const session = createSession(
      {
        observe(event) {
          if (event.type === "execute") executes.push(event.name);
        },
      },
      productionServices,
    );
    const { parts } = session.open("");
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    const compiled = (): number =>
      executes.splice(0).filter((name) => name === "partModel.compile").length;
    const submit = (model: IAutoMoviePartModel): void => {
      for (const owner of [parts, fresh.parts]) assert.ok(owner.update(model).success);
    };
    /** Faces of each bar that lie in the plane where the bars meet, 0.1 m up. */
    const caps = (model: IAutoMovieModel): readonly number[] =>
      model.parts.map(({ geometry, transform }) => {
        assert.ok(geometry.type === "mesh");
        const { indices, positions } = geometry.mesh;
        const at = (corner: number): number => indices?.[corner] ?? corner;
        // Positions have single precision.
        const level = (corner: number): boolean =>
          nclose(positions[3 * at(corner) + 1]! + (transform?.translation.y ?? 0), 0.1, 1e-7);
        const corners: number = indices?.length ?? positions.length / 3;
        let count: number = 0;
        for (let i: number = 0; i < corners; i += 3)
          if (level(i) && level(i + 1) && level(i + 2)) ++count;
        return count;
      });
    const look = () => {
      const warm = parts.appearance("post");
      assert.deepEqual(warm, fresh.parts.appearance("post"));
      return warm;
    };
    try {
      const all = [barPart("lower", "last"), barPart("upper", "first"), postPart(false)];
      for (const owner of [parts, fresh.parts]) assert.ok(owner.replace(all).success);
      const alone = look();
      assert.ok(alone.success, JSON.stringify(alone));
      assert.equal(compiled(), 2);
      const [capped] = caps(alone.value);
      assert.ok(capped! > 0);

      // The neighbour takes the end away on both sides. Only it and what holds the two are compiled.
      submit(postPart(true));
      const sewn = look();
      assert.ok(sewn.success, JSON.stringify(sewn));
      assert.deepEqual(caps(sewn.value), [0, 0]);
      assert.equal(compiled(), 2);

      // A neighbour that widens at once is no tangent one, so both keep the ends they had.
      submit(barPart("upper", "first", 0.15));
      const bent = look();
      assert.ok(!bent.success && bent.value !== null);
      assert.ok(bent.errors.some(({ path }) => path.includes("seams")), JSON.stringify(bent.errors));
      assert.equal(caps(bent.value)[0], capped);
      assert.equal(compiled(), 2);
      submit(barPart("upper", "first"));
      assert.deepEqual(look(), sewn);

      // Taking the neighbour away and putting it back holds no more than doing so once.
      const held: number[] = [];
      for (let i: number = 0; i < 4; ++i) {
        submit(postPart(false));
        assert.deepEqual(look(), alone);
        submit(postPart(true));
        assert.deepEqual(look(), sewn);
        held.push(session.database.memory().retained);
      }
      assert.deepEqual(held, held.map(() => held[0]));
    } finally {
      session.database.close();
      fresh.close();
    }
  });

  test("equal shapes and drawings of unrelated part models are made once", (): void => {
    const executes: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executes.push(event.name);
      },
    });
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    /** How many shapes, drawings and models were made since the last call. */
    const made = (): readonly number[] => {
      const names: readonly string[] = executes.splice(0);
      return ["partModel.forms", "partModel.drawing", "partModel.compile"].map(
        (name) => names.filter((one) => one === name).length,
      );
    };
    /** A bar with a name and a mass of its own. */
    const named = (id: string, kg: number, top: number = 0.05): IAutoMoviePartModel => {
      const { root } = barPart("bar", "last", top);
      assert.ok(root.part.type === "leaf");
      return {
        type: "part-model",
        id,
        root: {
          detail: "high",
          part: {
            ...root.part,
            element: { ...root.part.element!, weight: { type: "measured", kg } },
          },
        },
      };
    };
    const submit = (model: IAutoMoviePartModel): void => {
      for (const session of [compiler, fresh]) assert.ok(session.parts.update(model).success);
    };
    const look = (id: string) => {
      const drawn = compiler.parts.appearance(id);
      assert.ok(drawn.success, JSON.stringify(drawn));
      assert.deepEqual(drawn, fresh.parts.appearance(id));
      const masses = compiler.model.product(
        { type: "reference", target: "part-model", id },
        { type: "masses" },
      );
      assert.ok(masses.success);
      return { drawn, masses };
    };
    try {
      const all = [named("a", 1), named("b", 2), named("c", 3)];
      for (const session of [compiler, fresh]) assert.ok(session.parts.replace(all).success);
      const first = look("a");
      assert.deepEqual(made(), [1, 1, 1]);
      look("b");
      look("c");
      assert.deepEqual(made(), [0, 0, 2]);

      // A mass is no part of a shape, so only what weighs the bar is made again.
      submit(named("a", 5));
      assert.notDeepEqual(look("a").masses, first.masses);
      assert.deepEqual(made(), [0, 0, 1]);

      // Another drawing over the same shape, and then the way back.
      submit(named("a", 5, 0.04));
      assert.notDeepEqual(look("a").drawn, first.drawn);
      assert.deepEqual(made(), [0, 1, 1]);
      submit(named("a", 1));
      assert.deepEqual(look("a"), first);
      assert.deepEqual(made().slice(0, 2), [0, 0]);
    } finally {
      compiler.close();
      fresh.close();
    }
  });

  test("appearance-only material edits skip model.draw, model.form, model.contentProduct, and rigReading.rig while updating scene", (): void => {
    const executes: string[] = [];
    const session = createSession(
      {
        observe(event) {
          if (event.type === "execute") executes.push(event.name);
        },
      },
      productionServices,
    );
    const records = AutoMovieCompilerRecording.create({ registry: session.database });
    const readRig = AutoMovieCompilerRigReading.install({
      records,
      ...rigBindings(session.database),
    });
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    const red: IAutoMovieColor = { r: 0.8, g: 0.1, b: 0.1, a: 1, hex: "#cc1a1a" };
    const blue: IAutoMovieColor = { r: 0.1, g: 0.2, b: 0.9, a: 1, hex: "#1a33e6" };
    try {
      const m1 = paintedModel(2, red, 0.3);
      assert.ok(session.database.submit("", [m1]).success);
      assert.ok(fresh.replace([m1]).success);
      const view = session.open("");

      const readAll = () => {
        const scene = view.model.product("painted", { type: "scene" });
        const extent = view.model.product("painted", { type: "restExtent" });
        const solids = view.model.product("painted", { type: "solids" });
        const rig = view.run({}, (context) => ({
          success: true,
          value: readRig(context, { type: "reference", target: "model", id: "painted" }, { drawn: false }),
        }));
        return { scene, extent, solids, rig };
      };

      const first = readAll();
      assert.ok(first.scene.success && first.extent.success && first.solids.success && first.rig.success && first.rig.value.success);
      assert.deepEqual(first.scene, fresh.model.product("painted", { type: "scene" }));
      assert.deepEqual(first.extent, fresh.model.product("painted", { type: "restExtent" }));

      // Appearance-only edit: change baseColor and roughness only.
      const m2 = paintedModel(2, blue, 0.85);
      assert.ok(session.database.submit("", { update: [m2] }).success);
      assert.ok(fresh.update(m2).success);
      executes.splice(0);

      const second = readAll();
      assert.ok(second.scene.success && second.extent.success && second.solids.success && second.rig.success && second.rig.value.success);
      assert.deepEqual(second.scene, fresh.model.product("painted", { type: "scene" }));
      assert.deepEqual(second.extent, fresh.model.product("painted", { type: "restExtent" }));
      assert.deepEqual(second.solids, fresh.model.product("painted", { type: "solids" }));
      assert.notDeepEqual(second.scene.value.materials, first.scene.value.materials);
      assert.equal(second.scene.value.materials[0]?.roughness, 0.85);

      // Geometry, draw, computed content products, and rig reading must NOT re-execute on appearance edits.
      assert.equal(executes.filter((name) => name === "model.draw").length, 0);
      assert.equal(executes.filter((name) => name === "model.form").length, 0);
      assert.equal(executes.filter((name) => name === "model.contentProduct").length, 0);
      assert.equal(executes.filter((name) => name === "rigReading.rig").length, 0);

      // Positive control: changing part geometry re-executes form, contentProduct, and rigReading.rig.
      const m3 = paintedModel(5, blue, 0.85);
      assert.ok(session.database.submit("", { update: [m3] }).success);
      assert.ok(fresh.update(m3).success);
      executes.splice(0);

      const third = readAll();
      assert.ok(third.scene.success && third.extent.success && third.rig.success && third.rig.value.success);
      assert.deepEqual(third.extent, fresh.model.product("painted", { type: "restExtent" }));
      assert.notDeepEqual(third.extent, second.extent);
      assert.ok(executes.includes("model.form"));
      assert.ok(executes.includes("model.contentProduct"));
      assert.ok(executes.includes("rigReading.rig"));
    } finally {
      session.database.close();
      fresh.close();
    }
  });

  test("reuses invariant model queries across sessions via sharedStore and balances evicted store bytes back to zero", (): void => {
    const shared: IAutoMovieCompilerSharedStore = AutoMovieCompiler.createSharedStore({
      version: "model-shared-v1",
      capacity: 16 * 1024 * 1024,
    });
    const session1 = new AutoMovieCompiler({ shared });
    const session2Executes: string[] = [];
    const session2 = new AutoMovieCompiler({
      shared,
      observe(event) {
        if (event.type === "execute") session2Executes.push(event.name);
      },
    });
    const evicting = createSession({ capacity: 0, shared }, productionServices);
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    try {
      const model: IAutoMovieModelDeclaration = {
        ...box(3),
        id: "shared-box",
        parts: Array.from({ length: 8 }, (_, i) => ({
          id: `p-${i}`,
          shape: { type: "box", width: 1 + i * 0.2, height: 1, depth: 2 },
        })),
      };
      assert.ok(session1.replace([model]).success);
      assert.ok(session2.replace([model]).success);
      assert.ok(evicting.database.submit("", [model]).success);
      assert.ok(fresh.replace([model]).success);

      // Session 1 populates the shared store.
      const expectedExtent = fresh.model.product("shared-box", { type: "restExtent" });
      const expectedSolids = fresh.model.product("shared-box", { type: "solids" });
      const expectedScene = fresh.model.product("shared-box", { type: "scene" });
      const expectedDims = fresh.model.product("shared-box", { type: "dimensions" });
      assert.ok(expectedExtent.success && expectedSolids.success && expectedScene.success && expectedDims.success);

      assert.deepEqual(session1.model.product("shared-box", { type: "restExtent" }), expectedExtent);
      assert.deepEqual(session1.model.product("shared-box", { type: "solids" }), expectedSolids);
      assert.deepEqual(session1.model.product("shared-box", { type: "scene" }), expectedScene);
      assert.deepEqual(session1.model.product("shared-box", { type: "dimensions" }), expectedDims);
      assert.ok(shared.size > 0);
      assert.ok(shared.bytes > 0);

      // Session 2 reuses every invariant model query (draw, form, assembly, content, contentProduct) with 0 executions.
      session2Executes.length = 0;
      assert.deepEqual(session2.model.product("shared-box", { type: "restExtent" }), expectedExtent);
      assert.deepEqual(session2.model.product("shared-box", { type: "solids" }), expectedSolids);
      assert.deepEqual(session2.model.product("shared-box", { type: "scene" }), expectedScene);
      assert.deepEqual(session2.model.product("shared-box", { type: "dimensions" }), expectedDims);
      assert.equal(session2Executes.filter((name) => name === "model.draw").length, 0);
      assert.equal(session2Executes.filter((name) => name === "model.form").length, 0);
      assert.equal(session2Executes.filter((name) => name === "model.assembly").length, 0);
      assert.equal(session2Executes.filter((name) => name === "model.content").length, 0);
      assert.equal(session2Executes.filter((name) => name === "model.contentProduct").length, 0);

      // Evicting session (`capacity: 0`) drops every local record after the request, balancing store bytes to 0.
      const evictView = evicting.open("");
      assert.deepEqual(evictView.model.product("shared-box", { type: "restExtent" }), expectedExtent);
      const pub = evictView.model.compile("shared-box");
      const cold = fresh.model.compile("shared-box");
      assert.ok(pub.success && cold.success);
      assert.deepEqual(pub, cold);
      assert.deepEqual(pub.warnings, expectedExtent.warnings);
      assert.deepEqual(pub.warnings?.filter(({ producer }) => producer === "model.material")
        .map(({ segments }) => segments), [["parts", 0, "color"], ["parts", 0, "roughness"]]);
      const published = evictView.model.product(pub.value, { type: "restExtent" });
      assert.ok(published.success);
      assert.deepEqual(published, fresh.model.product(cold.value, { type: "restExtent" }));
      assert.deepEqual(published.value, expectedExtent.value);
      assert.deepEqual(published.warnings ?? [], []);
      assert.equal(evicting.database.memory().retained, 0);
      assert.equal(evicting.database.store.bytes, 0);
      assert.equal(evicting.database.store.charges.size, 0);

      // Shared store stays intact until explicitly closed, then releases all entries and bytes.
      assert.ok(shared.size > 0 && shared.bytes > 0);
      shared.close();
      assert.equal(shared.size, 0);
      assert.equal(shared.bytes, 0);
    } finally {
      session1.close();
      session2.close();
      evicting.database.close();
      fresh.close();
      shared.close();
    }
  });

  test("an answer that a query promises to be settled gives the same at every read, and nobody writes into it", (): void => {
    const promised: Set<string> = new Set();
    const answered: Set<string> = new Set();
    let assemblies = 0;
    const computed: IComputed[] = [];
    // What is frozen as soon as it is answered refuses every later write.
    const watch = (registry: IAutoMovieCompilerRegistry): IAutoMovieCompilerRegistry => ({
      register: <Key, Value, Kind extends string, Fallback>(
        definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
      ) => {
        if (definition.settled) promised.add(definition.name);
        return registry.register<Key, Value, Kind, Fallback>({
          ...definition,
          execute(context, key, before) {
            const answer = definition.execute(context, key, before);
            if (definition.settled) {
              if (definition.name === "partModel.assembleUse") ++assemblies;
              answered.add(definition.name);
              noteComputed(answer, definition.name, computed);
              freezePlain(answer);
            }
            return answer;
          },
        });
      },
    });
    const session = createSession({}, {
      ...productionServices,
      model: (registry, host) => productionServices.model(watch(registry), host),
      parts: (registry, host) => productionServices.parts(watch(registry), host),
    });
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    try {
      const painted = paintedModel(2, { r: 0.2, g: 0.3, b: 0.4, a: 1, hex: null }, 0.5);
      const vesselLeaf: IAutoMoviePartLeaf = {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          weight: { type: "measured", kg: 1 },
          color: "#808080",
          roughness: 0.5,
        },
        ports: {
          base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
        sites: {
          topFace: {
            frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] },
            surface: { type: "point" },
          },
        },
      };
      const tankAssembly: IAutoMoviePartAssembly = {
        type: "assembly",
        base: "vessel",
        uses: { vessel: { part: vesselLeaf } },
        joins: {},
        rig: {
          channels: [{ id: "level", unit: "share", range: { least: 0, most: 1 }, rest: 0.5 }],
        },
        outputs: [
          {
            channel: "level",
            factor: 1,
            to: { type: "fill", part: "vessel", share: 0.5, density: 1000 },
          },
        ],
      };
      const tank: IAutoMoviePartModel = {
        type: "part-model",
        id: "water-tank",
        root: { part: tankAssembly },
      };
      const parts: readonly IAutoMoviePartModel[] = [
        wheelPart(0.3),
        cartPart("cart", 1.2),
        barPart("lower", "last"),
        barPart("upper", "first"),
        postPart(true),
        tank,
        saloonModel(),
        cubeModel("crate", 0.2),
      ];
      assert.ok(fresh.replace([painted, ...parts]).success);
      const scene = fresh.model.product("painted", { type: "scene" });
      assert.ok(scene.success);
      const { id: _id, ...model } = scene.value;
      const given: IAutoMovieSuppliedModel = {
        type: "supplied-model", id: "given", source: { type: "asset", model },
      };
      assert.ok(fresh.add(given).success);
      assert.ok(session.database.submit("", [painted, ...parts, given]).success);
      const view = session.open("");
      const targets: readonly IAutoMovieCompilerModel.ISource[] = [
        { target: "model", id: "painted" },
        { target: "supplied-model", id: "given" },
        { target: "part-model", id: "cart" },
        { target: "part-model", id: "post" },
        { target: "part-model", id: "water-tank" },
      ];
      const requests: readonly IAutoMovieCompilerModel.IProduct[] = [
        ...targets.flatMap(
          (target): readonly IAutoMovieCompilerModel.IProduct[] =>
            [[target, { type: "scene" }], [target, { type: "solids" }], [target, { type: "restExtent" }]],
        ),
        [{ target: "part-model", id: "water-tank" }, { type: "fills" }],
        [{ target: "part-model", id: "water-tank" }, { type: "freedoms" }],
        [{ target: "part-model", id: "water-tank" }, { type: "sites" }],
        [{ target: "part-model", id: "water-tank" }, { type: "masses" }],
      ];
      for (const request of requests) {
        const made = view.model.product(...request);
        assert.ok(made.success, JSON.stringify(request));
        assert.deepEqual(made, fresh.model.product(...request));
      }
      // Exercise settled `partModel.mass` through a staged part-model rig read.
      const stagedRigInput = {
        space: { type: "space" as const, id: "empty", places: [] },
        bodies: [{
          id: "crate",
          rig: { type: "reference" as const, target: "part-model" as const, id: "crate" },
          fixed: true,
          start: {
            in: { type: "world" as const },
            place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        }],
        body: "crate",
        seconds: 1,
        request: { ports: ["middle"], controls: [] },
        statements: [],
        bindings: [],
        attachments: [],
      };
      const stagedRig = view.parts.scene(stagedRigInput);
      const freshStagedRig = fresh.parts.scene(stagedRigInput);
      assert.ok(stagedRig.success, JSON.stringify(stagedRig.success ? null : stagedRig.errors));
      assert.ok(freshStagedRig.success, JSON.stringify(freshStagedRig.success ? null : freshStagedRig.errors));
      assert.deepEqual(stagedRig.value.world("crate", 0), freshStagedRig.value.world("crate", 0));
      stagedRig.value.close();
      freshStagedRig.value.close();
      // Exercise settled space, spaceSolids and openingBlockers queries through an existing opening with a blocker.
      const openingPath: readonly string[] = ["r1", ...SALOON];
      const space: IAutoMoviePartSpace = saloonRooms({
        places: [
          {
            name: "crate",
            frame: { xyz: [4, 1, 2], xyzw: [0, 0, 0, 1] },
            use: { part: { type: "reference", target: "part-model", id: "crate" } },
          },
        ],
      });
      const passage = view.parts.passage(space, openingPath, { left: 90, right: -90 });
      const freshPassage = fresh.parts.passage(space, openingPath, { left: 90, right: -90 });
      assert.ok(passage.success && freshPassage.success);
      assert.deepEqual(passage, freshPassage);
      assert.equal(assemblies, 0);
      // Directly placed trees have their own settled assembly. Read the same
      // opening and blocker without model references, including both copies.
      const inline = saloonRooms({
        use: saloonModel().root,
        places: [{
          name: "crate",
          frame: { xyz: [4, 1, 2], xyzw: [0, 0, 0, 1] },
          use: cubeModel("crate", 0.2).root,
        }],
      });
      for (const room of ["r1", "r0"]) {
        const path = [room, ...SALOON];
        const state = { left: 90, right: -90 };
        const opened = view.parts.passage(inline, path, state);
        assert.ok(opened.success);
        assert.deepEqual(opened.value, passage.value);
        assert.deepEqual(opened, fresh.parts.passage(inline, path, state));
        assert.equal(assemblies, 2);
      }
      assert.ok(answered.has("partModel.assembleUse"));
      // Exercise settled `partModel.partUse` for both referenced and inline environment part uses.
      const partUseEnv: IAutoMovieEnvironmentDeclaration = {
        type: "environment",
        id: "part-use-env",
        entries: [
          {
            type: "place",
            id: "refCrate",
            place: { offset: { x: 0, y: 0, z: 0 } },
            content: {
              type: "object",
              model: { part: { type: "reference", target: "part-model", id: "crate" } },
            },
          },
          {
            type: "place",
            id: "inlineCrate",
            place: { offset: { x: 3, y: 0, z: 0 } },
            content: {
              type: "object",
              model: cubeModel("crate", 0.2).root,
            },
          },
        ],
      };
      const compiledPartUseEnv = view.environment.compile(partUseEnv);
      assert.ok(
        compiledPartUseEnv.success,
        JSON.stringify(compiledPartUseEnv.success ? null : compiledPartUseEnv.errors),
      );
      assert.deepEqual(compiledPartUseEnv, fresh.environment.compile(partUseEnv));
      assert.ok(answered.has("partModel.partUse"));
      assert.equal(assemblies, 2);
      assert.ok(promised.size > 0);
      assert.deepEqual([...answered].sort(), [...promised].sort());
      // Only the referenced blocker and referenced environment part use change when their declaration changes.
      const state = { left: 90, right: -90 };
      const original = view.parts.passage(inline, openingPath, state);
      for (const size of [0.3, 0.2]) {
        const crate = cubeModel("crate", size);
        assert.ok(session.database.submit("", { update: [crate] }).success);
        assert.ok(fresh.update(crate).success);
        const moved = view.parts.passage(space, openingPath, state);
        assert.ok(moved.success);
        assert.deepEqual(moved, fresh.parts.passage(space, openingPath, state));
        if (size === 0.3) assert.notDeepEqual(moved.value, passage.value);
        else assert.deepEqual(moved, passage);
        const fixed = view.parts.passage(inline, openingPath, state);
        assert.deepEqual(fixed, original);
        assert.deepEqual(fixed, fresh.parts.passage(inline, openingPath, state));
        const nextEnv = view.environment.compile(partUseEnv);
        assert.ok(nextEnv.success);
        assert.deepEqual(nextEnv, fresh.environment.compile(partUseEnv));
        if (size === 0.3) assert.notDeepEqual(nextEnv.value, compiledPartUseEnv.value);
        else assert.deepEqual(nextEnv, compiledPartUseEnv);
        assert.equal(assemblies, 2);
      }
      const wider = paintedModel(3, { r: 0.2, g: 0.3, b: 0.4, a: 1, hex: null }, 0.5);
      assert.ok(session.database.submit("", { update: [wider] }).success);
      assert.ok(fresh.update(wider).success);
      assert.deepEqual(view.model.product("painted", { type: "scene" }), fresh.model.product("painted", { type: "scene" }));
      // Invalid edit followed by repair matches pre-edit success and fresh (capacity: 0) including ordered findings.
      const initialFills = view.model.product({ target: "part-model", id: "water-tank" }, { type: "fills" });
      assert.ok(initialFills.success);
      const brokenTank: IAutoMoviePartModel = {
        ...tank,
        root: {
          part: {
            ...tankAssembly,
            outputs: [{ channel: "level", factor: 1, to: { type: "fill", part: "vessel", share: 0.5, density: -10 } }],
          },
        },
      };
      assert.ok(session.database.submit("", { update: [brokenTank] }).success);
      assert.ok(fresh.update(brokenTank).success);
      const brokenFills = view.model.product({ target: "part-model", id: "water-tank" }, { type: "fills" });
      assert.equal(brokenFills.success, false);
      assert.ok(brokenFills.errors.some(({ kind }) => kind === "range"));
      assert.deepEqual(brokenFills, fresh.model.product({ target: "part-model", id: "water-tank" }, { type: "fills" }));
      assert.ok(session.database.submit("", { update: [tank] }).success);
      assert.ok(fresh.update(tank).success);
      const repairedFills = view.model.product({ target: "part-model", id: "water-tank" }, { type: "fills" });
      assert.ok(repairedFills.success);
      assert.deepEqual(repairedFills, initialFills);
      assert.deepEqual(
        repairedFills,
        fresh.model.product({ target: "part-model", id: "water-tank" }, { type: "fills" }),
      );
      // The corner and edge tables of a hull are computed at their first read, and an edit changes none of them.
      assert.ok(computed.length > 0);
      for (const { holder, name, value, path } of computed)
        assert.ok(Object.is(Reflect.get(holder, name), value), path);
    } finally {
      session.database.close();
      fresh.close();
    }
  });
});

/** A field that its holder computes, with what the first read gave. */
interface IComputed {
  readonly holder: object;
  readonly name: string;
  readonly value: unknown;
  readonly path: string;
}

/** Note every field of a value that is computed when it is read. */
function noteComputed(value: unknown, path: string, into: IComputed[], seen: Set<object> = new Set()): void {
  if (value === null || typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return;
  if (value instanceof Map)
    for (const [key, held] of value) noteComputed(held, `${path}.${String(key)}`, into, seen);
  for (const name of Object.keys(value)) {
    const at: string = `${path}.${name}`;
    const held: unknown = Reflect.get(value, name);
    if (Object.getOwnPropertyDescriptor(value, name)?.get)
      into.push({ holder: value, name, value: held, path: at });
    noteComputed(held, at, into, seen);
  }
}
