import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentEntry,
  IAutoMovieModel,
  IAutoMovieModelPublication,
  IAutoMoviePartSpace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { familyFinding } from "../family/familyFinding";
import { modelForms } from "../model-form/modelForms";
import { ENVIRONMENT_MODEL } from "../model-runtime/ENVIRONMENT_MODEL";
import type { IModelInput } from "../model-runtime/IModelInput";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { LENT_PRODUCT } from "../model-runtime/LENT_PRODUCT";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { assembleModel } from "../model-runtime/assembleModel";
import { modelReader } from "../model-runtime/modelReader";
import { identity } from "../rigid-transforms/transform/identity";
import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentInput } from "./environmentInput";
import { installEnvironment } from "./installEnvironment";
import { placedModelPath } from "./placedModelPath";

const finish = { color: "#bbbbbb" };
const entries = [
  { type: "place", id: "block", content: { type: "mass", height: 1, finish, outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } } },
  { type: "place", id: "land", content: { type: "terrain", width: 20, depth: 20, tolerance: 0.01, finish, relief: { type: "plane", risePerX: 0.1 } } },
] as unknown as readonly IAutoMovieEnvironmentEntry[];

/**
 * A yard of a block on a slope whose layout is kept by its key, as a session keeps it. It counts how
 * often the placements of the kept layout and the borders of its patches are read.
 */
function yard(space?: IAutoMoviePartSpace) {
  let current = entries;
  const counts = { sources: 0, snapshots: 0, borders: 0, solids: 0 };
  const watched = (state: IEnvironmentState): IEnvironmentState => {
    const { layout: { placements, ...layout }, patches, collisions } = state;
    return { ...state,
      layout: Object.defineProperty(layout, "placements", { enumerable: true, get: () => { ++counts.snapshots; return placements; } }) as IEnvironmentState["layout"],
      get collisions() { ++counts.solids; return collisions; },
      patches: patches.map((patch) => ({ ...patch, support: Object.defineProperty({ ...patch.support }, "boundary",
        { enumerable: true, get: () => { ++counts.borders; return patch.support.boundary; } }) })) };
  };
  const context = {
    digest: digestTestContent,
    member: () => ({ id: "yard", field: (name: string) => name === "entries" ? { value: (++counts.sources, current) }
      : name === "space" && space ? { value: space } : undefined }),
  };
  const kept: Map<string, unknown> = new Map();
  type Definition = { name: string; key?: (input: unknown) => unknown; execute: (context: unknown, asked: { input: unknown }) => { value: unknown } };
  const registry = {
    register: (definition: Definition) => (_: unknown, asked: { input: unknown }) => {
      const key = definition.name === "environment.source"
        ? definition.name + digestTestContent(asked.input)
        : definition.key && definition.name + String(definition.key(asked.input));
      if (key !== undefined && kept.has(key)) return kept.get(key);
      const answer = definition.execute(context, asked);
      const result = definition.name === "environment.layout"
        ? { ...answer, value: watched(answer.value as IEnvironmentState) }
        : answer;
      if (key !== undefined) kept.set(key, result);
      return result;
    },
  } as unknown as IAutoMovieCompilerRegistry;
  const request = { run: (_: unknown, ask: (context: unknown) => unknown) => ask(context) } as unknown as IAutoMovieCompilerRequest;
  return { counts, environment: installEnvironment(registry)(request), edit(next: typeof entries) {
    current = next;
    for (const key of kept.keys()) if (key.startsWith("environment.source")) kept.delete(key);
  } };
}

test("an environment reports a missing space resolver and still lays its ordinary entries", () => {
  const { environment } = yard({ type: "space", id: "annex", places: [] });
  const result = environment.compile("yard");
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [["unsupported", "space"]]);
  assert.ok(result.value.placements.some(({ path }) => path[0] === "block"));
});

test("a question reads the kept layout, and only a compile copies it into a snapshot", (): void => {
  const { counts, environment } = yard();
  const first = environment.compile("yard");
  assert.ok(first.success);
  assert.equal(counts.snapshots, 1);

  const ask = (key: string | IAutoMovieCompiledEnvironment) => {
    const [anchors, props, layers] = [environment.anchors(key), environment.props(key), environment.spaceLayers(key)];
    assert.ok(anchors.success && props.success && layers.success);
    return { anchors: anchors.value, props: props.value, layers: layers.value };
  };
  const told = ask("yard");
  for (let i: number = 0; i < 20; ++i) assert.deepEqual(ask("yard"), told);
  assert.deepEqual(ask(first.value), told);
  assert.equal(counts.snapshots, 1);

  // Whoever writes into an answer or a snapshot reaches no other one.
  (told.anchors as unknown as { path: unknown }[])[0]!.path = ["changed"];
  (first.value.placements as unknown as { id: string }[])[0]!.id = "changed";
  const again = environment.compile("yard");
  assert.ok(again.success);
  assert.equal(counts.snapshots, 2);
  assert.notEqual(again.value.placements[0]!.id, "changed");
  assert.notDeepEqual(ask("yard").anchors, told.anchors);
});

test("the ground of a layer and the index of the solids are prepared once for all questions", (): void => {
  const { counts, environment } = yard();
  const spaces = environment.compile("yard");
  assert.ok(spaces.success);
  const spaceId: string = spaces.value.spaces[0]!.id;
  const height = (x: number): number => {
    const ground = environment.ground({ environment: "yard", spaceId, x, z: 5 });
    assert.ok(ground.success);
    return ground.value!.height;
  };
  const before: number = height(1);
  const prepared: number = counts.borders;
  for (let x: number = 2; x < 9; ++x) assert.ok(Math.abs(height(x) - before - 0.1 * (x - 1)) < 1e-9);
  assert.equal(counts.borders, prepared);

  const solids: number = counts.solids;
  const near = (x: number) => {
    const found = environment.collisionWithin({ environment: "yard", bound: { min: { x, y: 0.5, z: 0.5 }, max: { x, y: 0.5, z: 0.5 } } });
    assert.ok(found.success);
    return found.value.filter(({ geometry }) => geometry.kind !== "ground").length;
  };
  assert.deepEqual([near(0.5), near(-5), near(0.5)], [1, 0, 1]);
  assert.equal(counts.solids, solids + 1);
});

test("carries placed-model warnings through shared unseeded environment entries", (): void => {
  for (const count of [8, 16]) {
    let compileCount: number = 0;
    const baseScene: IAutoMovieModel = {
      id: "box",
      name: "box",
      origin: "generated",
      body: null,
      asset: null,
      parts: [{
        id: "body",
        name: "body",
        material: null,
        attachedBone: null,
        geometry: { type: "primitive", shape: { type: "box", width: 0.4, height: 0.4, depth: 0.4 } },
        transform: identity(),
      }],
      materials: [],
      images: [],
      affordances: [],
    };
    const pub = {
      key: "box-pub",
      model: { id: "box", name: "box" },
    } as unknown as IAutoMovieModelPublication;
    const modelWarnings = (withWarnings: boolean): readonly IAutoMovieCompilerFinding[] =>
      withWarnings
        ? [
            {
              ...familyFinding("model.looks", "missing", ["parts", 0, "color"], null, "Missing color on body.", "State a color."),
              severity: "warning" as const,
              path: "box.parts[0].color",
              sources: [],
            },
            {
              ...familyFinding("model.looks", "missing", ["parts", 0, "roughness"], null, "Missing roughness on body.", "State a roughness."),
              severity: "warning" as const,
              path: "box.parts[0].roughness",
              sources: [],
            },
          ]
        : [];
    const run = (withWarnings: boolean) => {
      compileCount = 0;
      const warnings = modelWarnings(withWarnings);
      const placedEntries: IAutoMovieEnvironmentEntry[] = Array.from({ length: count }, (_, i) => ({
        type: "place",
        id: `box_${i}`,
        place: { offset: { x: i, y: 0, z: 0 } },
        content: {
          type: "object",
          model: { type: "reference", target: "model", id: "box" },
        },
      })) as unknown as IAutoMovieEnvironmentEntry[];
      const modelService = {
        [ENVIRONMENT_MODEL]: () => {
          ++compileCount;
          return { success: true as const, value: pub, ...(warnings.length ? { warnings } : {}) };
        },
        [LENT_PRODUCT]: (_p: unknown, demand: { readonly type: string }) => {
          const val = demand.type === "scene"
            ? baseScene
            : demand.type === "fixedParts"
              ? ["body"]
              : demand.type === "joints"
                ? []
                : demand.type === "statedRig"
                  ? null
                  : { body: [] };
          return { success: true as const, value: val, ...(warnings.length ? { warnings } : {}) };
        },
      } as unknown as IAutoMovieCompilerModel;
      const ctx = {
        digest: digestTestContent,
        member: (target: string, id: string, scope: readonly unknown[] = []) =>
          target === "model" && id === "box" && scope.length === 0
            ? { id: "box", field: () => undefined }
            : target === "environment" && id === "yard"
              ? { id: "yard", field: (name: string) => (name === "entries" ? { value: placedEntries } : undefined) }
              : undefined,
      };
      const req = {
        model: modelService,
        run: (_site: unknown, ask: (context: unknown) => unknown) => ask(ctx),
      } as unknown as IAutoMovieCompilerRequest;
      return environmentInput(req, { target: "environment", id: "yard" });
    };

    const withWarn = run(true);
    assert.ok(withWarn.success);
    assert.equal(compileCount, 1);
    const outgoing: readonly IAutoMovieCompilerFinding[] = withWarn.warnings ?? [];
    assert.equal(outgoing.length, count * 2);
    for (let i: number = 0; i < count; ++i) {
      const firstWarn: IAutoMovieCompilerFinding = outgoing[2 * i]!;
      const secondWarn: IAutoMovieCompilerFinding = outgoing[2 * i + 1]!;
      assert.equal(firstWarn.severity, "warning");
      assert.equal(secondWarn.severity, "warning");
      assert.equal(firstWarn.kind, "dependency");
      assert.equal(secondWarn.kind, "dependency");
      assert.equal(firstWarn.segments[1], `box_${i}`);
      assert.equal(secondWarn.segments[1], `box_${i}`);
    }

    // Positive control: explicit values with zero model warnings emit zero outgoing warnings.
    const clean = run(false);
    assert.ok(clean.success);
    assert.equal(clean.warnings?.length ?? 0, 0);
  }
});

test("isolates shared base warnings from driven pose-preparation warnings and distinguishes distinct fault values", (): void => {
  const baseScene: IAutoMovieModel = {
    id: "door",
    name: "door",
    origin: "generated",
    body: null,
    asset: null,
    parts: [{
      id: "leaf",
      name: "leaf",
      material: null,
      attachedBone: null,
      geometry: { type: "primitive", shape: { type: "box", width: 0.4, height: 0.4, depth: 0.1 } },
      transform: identity(),
    }],
    materials: [],
    images: [],
    affordances: [],
  };
  const pub = { key: "door-pub", model: { id: "door", name: "door" } } as unknown as IAutoMovieModelPublication;
  // Pairs differing in one identity field at a time: iterations ([0] vs [1]), -0 vs 0, Infinity vs null.
  const iter0: IAutoMovieCompilerFinding = {
    ...familyFinding("model.looks", "missing", ["parts", 0, "color"], "same", "Shared reason.", "Fix."),
    severity: "warning",
    path: "door.parts[0].color",
    sources: [],
    iterations: [0],
  };
  const iter1: IAutoMovieCompilerFinding = { ...iter0, iterations: [1] };
  const negZero: IAutoMovieCompilerFinding = { ...iter0, iterations: [], value: -0 };
  const posZero: IAutoMovieCompilerFinding = { ...iter0, iterations: [], value: 0 };
  const infVal: IAutoMovieCompilerFinding = { ...iter0, iterations: [], value: Infinity };
  const nullVal: IAutoMovieCompilerFinding = { ...iter0, iterations: [], value: null };
  const sceneOnlyWarn: IAutoMovieCompilerFinding = {
    ...familyFinding("model.scene", "missing", ["scene", 0], "sceneOnly", "Scene warning.", "Fix."),
    severity: "warning",
    path: "door.scene[0]",
    sources: [],
  };
  const prepWarn: IAutoMovieCompilerFinding = {
    ...familyFinding("model.pose", "range", ["pose"], "prepOnly", "Pose prep warning.", "Fix."),
    severity: "warning",
    path: "door.pose",
    sources: [],
  };
  const runBuilding = (drivenFirst: boolean) => {
    let prepareCalls: number = 0;
    const drivenOpening = {
      id: "open_a",
      fill: {
        type: "model",
        model: { type: "reference", target: "model", id: "door" },
        values: { hinge: 10 },
      },
    };
    const idleOpening = {
      id: "open_b",
      fill: {
        type: "model",
        model: { type: "reference", target: "model", id: "door" },
      },
    };
    const makeBuilding = (id: string, x: number) => ({
      type: "place",
      id,
      place: { offset: { x, y: 0, z: 0 } },
      content: {
        type: "building",
        finish: { type: "reference", target: "material", id: "wall" },
        floor: { type: "reference", target: "material", id: "floor" },
        levels: [
          {
            id: "L0",
            openings: drivenFirst ? [drivenOpening, idleOpening] : [idleOpening, drivenOpening],
          },
        ],
      },
    });
    const placedEntries = [
      makeBuilding("house_cold", 0),
      makeBuilding("house_warm", 10),
    ] as unknown as IAutoMovieEnvironmentEntry[];
    const modelService = {
      [ENVIRONMENT_MODEL]: () => ({
        success: true as const,
        value: pub,
        warnings: [iter0, iter1, negZero, posZero, infVal, nullVal],
      }),
      [LENT_PRODUCT]: (_p: unknown, demand: { readonly type: string }) => {
        const val = demand.type === "scene"
          ? baseScene
          : demand.type === "fixedParts"
            ? []
            : demand.type === "joints"
              ? [{
                  id: "hinge",
                  parent: null,
                  kind: "hinge",
                  rest: identity(),
                  parts: ["leaf"],
                  axes: [{ channel: "angle", direction: { x: 0, y: 1, z: 0 }, unit: "deg", home: 0, range: [0, 90] }],
                }]
              : demand.type === "statedRig"
                ? null
                : { leaf: [] };
        return demand.type === "scene"
          ? { success: true as const, value: val, warnings: [sceneOnlyWarn] }
          : { success: true as const, value: val };
      },
      prepare: () => {
        ++prepareCalls;
        return {
          success: true as const,
          value: { read: () => ({ success: true as const, value: null }) },
          warnings: [prepWarn],
        };
      },
    } as unknown as IAutoMovieCompilerModel;
    const ctx = {
      digest: digestTestContent,
      member: (target: string, id: string, scope: readonly unknown[] = []) =>
        target === "model" && id === "door" && scope.length === 0
          ? { id: "door", field: () => undefined }
          : target === "environment" && id === "yard"
            ? { id: "yard", field: (name: string) => (name === "entries" ? { value: placedEntries } : undefined) }
            : undefined,
    };
    const req = {
      model: modelService,
      run: (_site: unknown, ask: (context: unknown) => unknown) => ask(ctx),
    } as unknown as IAutoMovieCompilerRequest;
    const res = environmentInput(req, { target: "environment", id: "yard" });
    return { res, prepareCalls };
  };

  for (const drivenFirst of [true, false]) {
    const { res, prepareCalls } = runBuilding(drivenFirst);
    assert.ok(res.success);
    assert.ok(prepareCalls >= 2, `expected model.prepare to run on both buildings, got ${prepareCalls}`);
    const warns = res.warnings ?? [];
    const cold = warns.filter((w) => w.segments[1] === "house_cold");
    const warm = warns.filter((w) => w.segments[1] === "house_warm");
    // Idle opening (open_b) must NEVER receive prepWarn, only the 7 distinct base warnings.
    const coldIdle = cold.filter((w) => w.segments.includes("open_b"));
    const warmIdle = warm.filter((w) => w.segments.includes("open_b"));
    assert.equal(coldIdle.length, 7, `cold idle got ${coldIdle.length} warnings`);
    assert.equal(warmIdle.length, 7, `warm idle got ${warmIdle.length} warnings`);
    // Driven opening (open_a) gets the 7 distinct base warnings plus prepWarn = 8.
    const coldDriven = cold.filter((w) => w.segments.includes("open_a"));
    const warmDriven = warm.filter((w) => w.segments.includes("open_a"));
    assert.equal(coldDriven.length, 8, `cold driven got ${coldDriven.length} warnings`);
    assert.equal(warmDriven.length, 8, `warm driven got ${warmDriven.length} warnings`);
    // Cold and warm emission order across openings must match identically (grouped per occurrence).
    const orderTag = (list: readonly IAutoMovieCompilerFinding[]): string[] =>
      list.map((w) => {
        const c = w.causes?.[0];
        const v: string = Object.is(c?.value, -0) ? "-0" : String(c?.value);
        return `${String(w.segments[6])}:${v}:${(c?.iterations ?? []).join(",")}`;
      });
    assert.deepEqual(orderTag(cold), orderTag(warm));
  }
});

test("string questions share source assembly until an entry or its findings change", () => {
  const { counts, environment, edit } = yard();
  const before = environment.anchors("yard");
  assert.ok(before.success);
  for (const n of [8, 16]) {
    for (let i = 0; i < n; ++i) assert.deepEqual(environment.anchors("yard"), before);
    assert.equal(counts.sources, 1);
  }
  const duplicate = [...entries, entries[0]!];
  edit(duplicate);
  const failed = environment.anchors("yard");
  assert.ok(!failed.success);
  assert.equal(failed.errors[0]!.kind, "duplicate");
  assert.deepEqual(environment.anchors("yard"), failed);
  assert.equal(counts.sources, 2);
  edit(entries.slice(1));
  const changed = environment.anchors("yard");
  const fresh = yard();
  fresh.edit(entries.slice(1));
  assert.deepEqual(changed, fresh.environment.anchors("yard"));
  assert.notDeepEqual(changed, before);
  assert.equal(counts.sources, 3);
});

test("moved door routes resolve nonempty state once per distinct state with zero setup on unmoved routes (#8249/#8110)", (): void => {
  function buildDoorRecord(partCount: number): IModelRecord {
    const parts = Array.from({ length: partCount }, (_, i) => ({
      id: `leaf_${i}`,
      shape: { type: "box" as const, width: 0.1, height: 0.2, depth: 0.05 },
    }));
    const connections = parts.map(({ id }, i) => ({
      parent: { part: null, offset: { x: 0.2 + i * 0.1, y: 0.5, z: 0 } },
      child: { part: id },
    }));
    const input: IModelInput = {
      id: `door_${partCount}`,
      family: "door",
      name: "door",
      stands: false,
      dimensions: {},
      provenance: { models: {}, bands: {}, figures: {}, units: {} },
      parts,
      connections,
      joints: [
        {
          id: "hinge",
          kind: "hinge",
          at: { part: null },
          carries: parts.map(({ id }) => id),
          travel: 90,
        },
      ],
      sites: [
        {
          id: "threshold",
          at: { part: "leaf_0", align: { y: "max" } },
          width: 0.6,
          depth: 0.4,
        },
      ],
      materials: [],
      images: [],
      fragments: [],
      lines: [],
      physics: { mass: 10, material: "wood" },
    };
    const issues = new ModelIssues();
    const record = assembleModel(
      input,
      (shape, physical, index) =>
        issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      issues,
    );
    assert.equal(issues.errors.length, 0);
    assert.equal(Object.keys(record.solids).length, partCount);
    return record;
  }

  function createDoorHarness(partCount: number, withGround: boolean) {
    const base = buildDoorRecord(partCount);
    let rangeReads: number = 0;
    let unitReads: number = 0;
    let prepareCalls: number = 0;
    let batchCalls: number = 0;
    let lastScene: readonly unknown[] = [];
    const joint = base.joints[0]!;
    const axis = joint.axes[0]!;
    const countedRecord: IModelRecord = {
      ...base,
      joints: [
        {
          ...joint,
          axes: [
            {
              direction: axis.direction,
              home: axis.home,
              channel: axis.channel,
              get unit() {
                ++unitReads;
                return axis.unit;
              },
              get range() {
                ++rangeReads;
                return axis.range;
              },
            },
          ],
        },
      ],
    };
    const pub: IAutoMovieModelPublication = {
      key: `door-${partCount}-pub`,
      model: base.model,
    };
    let extraNote: number = 0;
    const buildEntries = (): readonly IAutoMovieEnvironmentEntry[] => [
      {
        type: "place",
        id: "floor",
        content: {
          type: "terrain",
          width: 10,
          depth: 10,
          tolerance: 0.1,
          finish,
          relief: { type: "plane", risePerX: 0 },
        },
      },
      {
        type: "place",
        id: "door",
        place: { offset: { x: 0, y: 0, z: 0 } },
        content: {
          type: "object",
          model: { type: "reference", target: "model", id: base.model.id },
          ...(withGround ? { grounds: ["threshold"] } : {}),
        },
      },
      ...(extraNote > 0
        ? [
            {
              type: "place",
              id: `marker_${extraNote}`,
              place: { offset: { x: 4, y: 0, z: 4 } },
              content: {
                type: "mass",
                height: 0.2,
                finish,
                outline: { type: "rectangle", x: 4, z: 4, width: 0.2, depth: 0.2 },
              },
            },
          ]
        : []),
    ] as unknown as readonly IAutoMovieEnvironmentEntry[];

    const modelService = {
      [ENVIRONMENT_MODEL]: () => ({ success: true as const, value: pub }),
      [LENT_PRODUCT]: (_p: unknown, demand: { readonly type: string }) => {
        const val =
          demand.type === "scene"
            ? base.scene
            : demand.type === "fixedParts"
              ? []
              : demand.type === "joints"
                ? base.joints
                : demand.type === "statedRig"
                  ? null
                  : base.solids;
        return { success: true as const, value: val };
      },
      product: (_p: unknown, demand: { readonly type: string }) => {
        if (demand.type === "solids") return { success: true as const, value: base.solids };
        return { success: true as const, value: null };
      },
      prepare: (_p: unknown, preparation: Parameters<typeof modelReader>[1]) => {
        ++prepareCalls;
        const inner = modelReader(countedRecord, preparation);
        // Count batch state resolutions and poses separately from prepare's copyPlainContent(record.joints).
        rangeReads = 0;
        unitReads = 0;
        return {
          success: true as const,
          value: {
            joints: inner.joints,
            read: inner.read,
            batch: ((requests: Parameters<typeof inner.batch>[0]) => {
              ++batchCalls;
              return inner.batch(requests);
            }) as typeof inner.batch,
          },
        };
      },
    } as unknown as IAutoMovieCompilerModel;

    const kept: Map<string, unknown> = new Map();
    const ctx = {
      digest: digestTestContent,
      service: (_name: string, fn: (arg: unknown) => unknown, arg: unknown) => {
        if (arg && typeof arg === "object" && "scene" in arg)
          lastScene = (arg as { readonly scene: readonly unknown[] }).scene;
        return fn(arg);
      },
      member: (target: string, id: string, scope: readonly unknown[] = []) =>
        target === "model" && id === base.model.id && scope.length === 0
          ? { id, field: () => undefined }
          : target === "environment" && id === "yard"
            ? { id: "yard", field: (name: string) => (name === "entries" ? { value: buildEntries() } : undefined) }
            : undefined,
    };
    type Def = {
      name: string;
      key?: (input: unknown) => unknown;
      execute: (context: unknown, asked: { input: unknown }) => { value: unknown };
    };
    const registry = {
      register: (def: Def) => (_: unknown, asked: { input: unknown }) => {
        const key =
          def.name === "environment.source"
            ? def.name + digestTestContent(asked.input)
            : def.key
              ? def.name + String(def.key(asked.input))
              : undefined;
        if (key !== undefined && kept.has(key)) return kept.get(key);
        const answer = def.execute(ctx, asked);
        if (key !== undefined) kept.set(key, answer);
        return answer;
      },
    } as unknown as IAutoMovieCompilerRegistry;
    const req = {
      model: modelService,
      run: (_site: unknown, ask: (context: unknown) => unknown) => ask(ctx),
    } as unknown as IAutoMovieCompilerRequest;
    const environment = installEnvironment(registry)(req);
    return {
      environment,
      base,
      reset() {
        rangeReads = 0;
        unitReads = 0;
        prepareCalls = 0;
        batchCalls = 0;
      },
      counts: () => ({ rangeReads, unitReads, prepareCalls, batchCalls }),
      scene: () => lastScene,
      editUnread(next: number) {
        extraNote = next;
        for (const k of kept.keys()) if (k.startsWith("environment.source")) kept.delete(k);
      },
    };
  }

  for (const partCount of [8, 16]) {
    for (const withGround of [false, true]) {
      const h = createDoorHarness(partCount, withGround);
      const compiled = h.environment.compile("yard");
      assert.ok(compiled.success);
      const routeBase = {
        body: {
          shapes: [
            {
              kind: "capsule" as const,
              id: "agent",
              material: "wood",
              radius: 0.25,
              halfLength: 0.6,
              transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
          contacts: [{ x: 0, z: 0 }],
          turning: { radius: 0, courses: [0] },
          slope: 0.5,
          step: 0.2,
          gap: 0.2,
        },
        from: { position: { x: 2, y: 0, z: 4 }, heading: 90 },
        to: { position: { x: 8, y: 0, z: 4 } },
        spacing: 0.5,
        most: 64,
      };

      // Zero setup for no moves.
      h.reset();
      const unmoved = h.environment.route({ environment: compiled.value, ...routeBase, states: [] });
      assert.ok(unmoved.success, JSON.stringify(unmoved.success ? [] : unmoved.errors));
      assert.deepEqual(h.counts(), { rangeReads: 0, unitReads: 0, prepareCalls: 0, batchCalls: 0 });

      // Cold moved door: 1 batch, 1 state resolution (6 range reads), 1 pose across P solids + G pose.
      h.reset();
      const moved45 = h.environment.route({
        environment: compiled.value,
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [45] } }],
      });
      assert.ok(moved45.success, JSON.stringify(moved45.success ? [] : moved45.errors));
      assert.deepEqual(h.counts(), { rangeReads: 6, unitReads: 1, prepareCalls: 1, batchCalls: 1 });
      const scene45 = h.scene();
      const doorId: string = compiled.value.placements.find((p) => p.path[0] === "door")!.id;
      const doorShapes = scene45.filter((s) => (s as { entryId: string }).entryId === doorId);
      assert.equal(doorShapes.length, partCount + (withGround ? 1 : 0));

      // Fresh environment snapshot oracle produces identical moved scene and route.
      const fresh = createDoorHarness(partCount, withGround);
      const fresh45 = fresh.environment.route({
        environment: "yard",
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [45] } }],
      });
      assert.deepEqual(fresh45, moved45);
      assert.deepEqual(fresh.scene(), scene45);

      // Changed state (60 deg) resolves once and updates door solids; undo (45 deg) matches cold bit-for-bit.
      h.reset();
      const moved60 = h.environment.route({
        environment: compiled.value,
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [60] } }],
      });
      assert.ok(moved60.success);
      assert.deepEqual(h.counts(), { rangeReads: 6, unitReads: 1, prepareCalls: 1, batchCalls: 1 });
      assert.notDeepEqual(h.scene(), scene45);

      h.reset();
      const undone45 = h.environment.route({
        environment: compiled.value,
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [45] } }],
      });
      assert.deepEqual(undone45, moved45);
      assert.deepEqual(h.scene(), scene45);

      // Invalid state (out-of-range 120 deg) resolves once and reports dependency error.
      h.reset();
      const invalid = h.environment.route({
        environment: compiled.value,
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [120] } }],
      });
      assert.equal(invalid.success, false);
      assert.equal(h.counts().rangeReads, 6);
      assert.equal(h.counts().unitReads, 1);
      assert.ok(invalid.errors.some((e) => e.reason.includes("Coordinate outside travel")));

      // Unread edit changes environment source while retained compiled snapshot stays isolated.
      h.editUnread(1);
      h.reset();
      const retainedAfterEdit = h.environment.route({
        environment: compiled.value,
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [45] } }],
      });
      assert.deepEqual(retainedAfterEdit, moved45);
      assert.deepEqual(h.scene(), scene45);
      assert.equal(h.counts().rangeReads, 6);
    }
  }
});

test("environmentInput preserves valid placements when inline admission attaches errors to selection runs", () => {
  const duplicateFinding: IAutoMovieCompilerFinding<"declaration"> = {
    ...familyFinding(
      "environment.declaration",
      "declaration",
      ["entries", 1, "id"],
      "stop",
      "A sibling owns this id.",
      "Choose a distinct id.",
    ),
    path: "$.entries[1].id",
    sources: [],
  };
  const issues = new ModelIssues();
  const boxInput: IModelInput = {
    id: "box",
    family: "model",
    name: "box",
    stands: false,
    dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [
      { id: "body", shape: { type: "box", width: 1, height: 1, depth: 1 }, material: "wood" },
    ],
    connections: [],
    joints: [],
    sites: [],
    materials: [],
    images: [],
    fragments: [],
    lines: [],
    physics: { mass: 1, material: "wood" },
  };
  const record: IModelRecord = assembleModel(
    boxInput,
    (shape, physical, index) =>
      issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
    issues,
  );
  const publication = { key: "box-pub", model: record.model } as IAutoMovieModelPublication;
  const modelService = {
    [ENVIRONMENT_MODEL]: () => ({ success: true as const, value: publication }),
    [LENT_PRODUCT]: (_pub: unknown, demand: { type: string }) => {
      switch (demand.type) {
        case "scene": return { success: true as const, value: record.scene };
        case "fixedParts": return { success: true as const, value: ["body"] };
        case "joints": return { success: true as const, value: [] };
        case "statedRig": return { success: true as const, value: null };
        case "solids": return { success: true as const, value: record.solids };
        default: throw new Error(`Unexpected demand ${demand.type}`);
      }
    },
  } as unknown as IAutoMovieCompilerModel;

  const context = {
    digest: digestTestContent,
    member: (target: string, id: string) =>
      target === "model" && id === "box" ? { id } : undefined,
  };
  const request = {
    model: modelService,
    run: (_site: unknown, ask: (ctx: unknown) => { success: boolean; value: unknown; errors?: readonly IAutoMovieCompilerFinding[] }) => {
      const inner = ask(context);
      return {
        success: false,
        value: inner.value,
        errors: [duplicateFinding, ...(inner.success ? [] : (inner.errors ?? []))],
      };
    },
  } as unknown as IAutoMovieCompilerRequest;

  const result = environmentInput(
    request,
    { target: "environment", id: "yard" },
    () => ({
      success: true,
      value: {
        key: "yard-key",
        source: {
          type: "environment",
          id: "yard",
          entries: [
            { type: "place", id: "stop", place: { offset: { x: 5, y: 0, z: 0 } }, content: { type: "object", model: { type: "reference", target: "model", id: "box" } } },
            { type: "place", id: "missing", place: { offset: { x: 10, y: 0, z: 0 } }, content: { type: "object", model: { type: "reference", target: "model", id: "nobody" } } },
          ],
        } as unknown as IEnvironmentInput["source"],
        placed: [
          {
            type: "place",
            id: "stop",
            still: true,
            uses: [{ model: { type: "reference", target: "model", id: "box" } }],
          },
          {
            type: "place",
            id: "missing",
            still: true,
            uses: [{ model: { type: "reference", target: "model", id: "nobody" } }],
          },
        ],
      },
    }),
  );

  assert.equal(result.success, false);
  assert.ok(result.value !== null);
  assert.deepEqual(result.value.unavailable, ["missing"]);
  assert.equal(
    pathNode(
      result.value.models,
      placedModelPath("stop", { type: "reference", target: "model", id: "box" }),
    ).value?.publication,
    publication,
  );
  // Inline admission finding is deduplicated once rather than repeated per ref; missing ref finding is preserved.
  const duplicates = result.errors.filter((e) => e.reason === "A sibling owns this id.");
  const missingRefs = result.errors.filter((e) => e.kind === "reference" && e.reason === "Missing placed model.");
  assert.equal(duplicates.length, 1);
  assert.equal(missingRefs.length, 1);
});
