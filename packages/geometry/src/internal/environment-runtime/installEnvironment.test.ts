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
import { ENVIRONMENT_MODEL } from "../model-runtime/ENVIRONMENT_MODEL";
import { LENT_PRODUCT } from "../model-runtime/LENT_PRODUCT";
import { identity } from "../rigid-transforms/transform/identity";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentInput } from "./environmentInput";
import { installEnvironment } from "./installEnvironment";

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
  const baseWarnA: IAutoMovieCompilerFinding = {
    ...familyFinding("model.looks", "missing", ["parts", 0, "color"], "valA", "Shared reason.", "Fix A."),
    severity: "warning",
    path: "door.parts[0].color",
    sources: [],
  };
  const baseWarnB: IAutoMovieCompilerFinding = {
    ...familyFinding("model.looks", "missing", ["parts", 0, "color"], "valB", "Shared reason.", "Fix B."),
    severity: "warning",
    path: "door.parts[0].color",
    sources: [],
  };
  const prepWarn: IAutoMovieCompilerFinding = {
    ...familyFinding("model.pose", "range", ["pose"], "prepOnly", "Pose prep warning.", "Fix prep."),
    severity: "warning",
    path: "door.pose",
    sources: [],
  };
  // Entry 0 drives the joint (triggers model.prepare); Entry 1 is a jointed placement with no drive.
  const runOrder = (drivenFirst: boolean) => {
    const drivenEntry = {
      type: "place",
      id: "driven",
      place: { offset: { x: 0, y: 0, z: 0 } },
      content: {
        type: "object",
        model: { type: "reference", target: "model", id: "door" },
        values: { hinge: 10 },
      },
    };
    const idleEntry = {
      type: "place",
      id: "idle",
      place: { offset: { x: 2, y: 0, z: 0 } },
      content: {
        type: "object",
        model: { type: "reference", target: "model", id: "door" },
      },
    };
    const placedEntries = (drivenFirst ? [drivenEntry, idleEntry] : [idleEntry, drivenEntry]) as unknown as IAutoMovieEnvironmentEntry[];
    const modelService = {
      [ENVIRONMENT_MODEL]: () => ({
        success: true as const,
        value: pub,
        warnings: [baseWarnA, baseWarnB],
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
        return { success: true as const, value: val };
      },
      prepare: () => ({
        success: true as const,
        value: { read: () => ({ success: true as const, value: null }) },
        warnings: [prepWarn],
      }),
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
    return environmentInput(req, { target: "environment", id: "yard" });
  };
  const firstDriven = runOrder(true);
  const firstIdle = runOrder(false);
  assert.ok(firstDriven.success && firstIdle.success);
  // Idle entry must NEVER inherit driven entry's pose-prep warning, regardless of entry order.
  const idleWarningsA = (firstDriven.warnings ?? []).filter((w) => w.segments[1] === "idle");
  const idleWarningsB = (firstIdle.warnings ?? []).filter((w) => w.segments[1] === "idle");
  assert.equal(idleWarningsA.length, 2, `idle entry inherited extra warnings: ${JSON.stringify(idleWarningsA)}`);
  assert.equal(idleWarningsB.length, 2);
  // Both base warnings with distinct values (valA vs valB) must be preserved without collapsing.
  assert.deepEqual(
    idleWarningsA.map((w) => w.causes?.[0]?.value),
    ["valA", "valB"],
  );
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
