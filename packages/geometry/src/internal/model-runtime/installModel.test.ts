import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { installModel } from "./installModel";
import { modelKey } from "./modelKey";

vi.mock(import("./modelKey"), async (original) => ({ modelKey: vi.fn((await original()).modelKey) }));

interface ICachedHarness {
  readonly view: IAutoMovieCompilerModel;
  readonly executions: Map<string, number>;
  readonly services: Map<string, number>;
  set(declaration: IAutoMovieModelDeclaration): void;
  resetCounts(): void;
}

/**
 * Cache-capable harness with per-query dependency tracking and service counters.
 *
 * Pure queries (`model.form`, `model.draw`, `model.contentProduct`) depend only
 * on their input key, while declaration-reading queries (`model.bind`,
 * `model.product`, `model.publication`) record which declaration revision they
 * observed and reuse cached answers across unchanged reads.
 */
function createCachedModelHarness(): ICachedHarness {
  const store = new Map<string, { revision: number; value: IAutoMovieModelDeclaration }>();
  const cache = new Map<
    string,
    {
      readonly result: unknown;
      readonly opaque: boolean;
      readonly reads: ReadonlyMap<string, number>;
    }
  >();
  const executions = new Map<string, number>();
  const services = new Map<string, number>();
  const activeReads: Map<string, number>[] = [];

  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      return (context, key) => {
        const projected: unknown = definition.key
          ? definition.key(key.input)
          : key.input;
        const cacheKey: string = `${definition.name}:${JSON.stringify(projected)}`;
        const entry = cache.get(cacheKey);
        if (entry) {
          let valid: boolean = true;
          for (const [id, rev] of entry.reads) {
            if ((store.get(id)?.revision ?? -1) !== rev) {
              valid = false;
              break;
            }
          }
          if (valid) {
            const parent = activeReads[activeReads.length - 1];
            if (parent) {
              for (const [id, rev] of entry.reads) parent.set(id, rev);
            }
            return (
              entry.opaque ? entry.result : structuredClone(entry.result)
            ) as never;
          }
        }
        executions.set(definition.name, (executions.get(definition.name) ?? 0) + 1);
        const ownReads = new Map<string, number>();
        activeReads.push(ownReads);
        let result: unknown;
        try {
          result = definition.execute(context, key);
        } finally {
          activeReads.pop();
        }
        const parent = activeReads[activeReads.length - 1];
        if (parent) {
          for (const [id, rev] of ownReads) parent.set(id, rev);
        }
        const opaque: boolean = Boolean(definition.opaque);
        cache.set(cacheKey, {
          result: opaque ? result : structuredClone(result),
          opaque,
          reads: ownReads,
        });
        return (opaque ? result : structuredClone(result)) as never;
      };
    },
  };

  const bind = installModel(registry, []);
  const request: IAutoMovieCompilerRequest = {
    model: undefined as unknown as IAutoMovieCompilerModel,
    environment: undefined as unknown as IAutoMovieCompilerRequest["environment"],
    motion: undefined as unknown as IAutoMovieCompilerRequest["motion"],
    staging: undefined as unknown as IAutoMovieCompilerRequest["staging"],
    with() {
      return request;
    },
    run(site, operation) {
      const local: IAutoMovieDeclaration | undefined = site.local;
      const context: IAutoMovieCompilerQueryContext = {
        digest(value: unknown): string {
          return JSON.stringify(value) ?? "";
        },
        size(value: unknown): number {
          return (JSON.stringify(value) ?? "").length;
        },
        member(type, id) {
          if (type !== "model") return undefined;
          let decl: IAutoMovieModelDeclaration | undefined;
          if (local && local.type === "model" && local.id === id) {
            decl = local;
            activeReads[activeReads.length - 1]?.set(`local:${id}`, -2);
          } else {
            const stored = store.get(id);
            if (!stored) return undefined;
            decl = stored.value;
            activeReads[activeReads.length - 1]?.set(id, stored.revision);
          }
          const record: Record<string, unknown> = decl as unknown as Record<
            string,
            unknown
          >;
          return {
            id: decl.id,
            field(name: string) {
              return Object.hasOwn(record, name)
                ? { value: record[name] }
                : undefined;
            },
            child() {
              return undefined;
            },
          } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>;
        },
        index() {
          return [];
        },
        service(name, fn, input) {
          services.set(name, (services.get(name) ?? 0) + 1);
          return fn(input);
        },
      };
      return operation(context) as never;
    },
  };

  return {
    view: bind(request),
    executions,
    services,
    set(declaration: IAutoMovieModelDeclaration): void {
      const prev: number = store.get(declaration.id)?.revision ?? 0;
      store.set(declaration.id, { revision: prev + 1, value: declaration });
    },
    resetCounts(): void {
      executions.clear();
      services.clear();
    },
  };
}

function baseModel(
  overrides: Partial<IAutoMovieModelDeclaration> = {},
): IAutoMovieModelDeclaration {
  return {
    type: "model",
    id: "widget",
    name: "Widget",
    draw: { family: "widget", units: { width: "m" }, fixed: { width: 1 } },
    physics: null,
    parts: [
      {
        id: "shape",
        color: "#111111",
        shape: { type: "box", width: { dimension: "width" }, height: 1, depth: 1 },
      },
    ],
    ...overrides,
  };
}

describe("installModel products, findings, isolation, and caching", () => {
  test("reports all independent bind, assembly, and fit findings in deterministic order with retained partial values", () => {
    const { view } = createCachedModelHarness();
    const multiFault: IAutoMovieModelDeclaration = baseModel({
      parts: [
        {
          id: "badDim",
          shape: {
            type: "box",
            width: { dimension: "unknown" },
            height: 1,
            depth: 1,
          },
        },
        { id: "dup", shape: { type: "box", width: 1, height: 1, depth: 1 } },
        { id: "dup", shape: { type: "box", width: 2, height: 1, depth: 1 } },
      ],
      fits: [{ parts: ["dup", "ghost"], depth: 0.01 }],
    });

    const expectedFaults = [
      ["model.bind", "reference", ["parts", 0, "shape", "width"]],
      ["model.assembly", "duplicate", ["parts", 2, "id"]],
      ["model.fit", "reference", ["fits", 0, "parts", 1]],
    ];

    const dims = view.product(multiFault, { type: "dimensions" });
    assert.equal(dims.success, false);
    assert.deepEqual(
      dims.errors.map((e) => [e.producer, e.kind, e.segments]),
      expectedFaults,
    );
    assert.deepEqual(dims.value, { width: 1 });

    const prov = view.product(multiFault, { type: "provenance" });
    assert.equal(prov.success, false);
    assert.deepEqual(
      prov.errors.map((e) => [e.producer, e.kind, e.segments]),
      expectedFaults,
    );
    assert.deepEqual(prov.value, {
      bands: {},
      figures: {},
      models: {},
      units: { width: "m" },
    });
  });

  test("preserves live/published/full-record parity, mutation isolation, and cache reuse across edits", () => {
    const harness = createCachedModelHarness();
    const { view, executions, services } = harness;
    harness.set(baseModel());

    const compiled = view.compile("widget");
    assert.equal(compiled.success, true);
    const liveDims = view.product("widget", { type: "dimensions" });
    const pubDims = view.product(compiled.value, { type: "dimensions" });
    const liveProv = view.product("widget", { type: "provenance" });
    const pubProv = view.product(compiled.value, { type: "provenance" });
    assert.equal(liveDims.success, true);
    assert.equal(pubDims.success, true);
    assert.equal(liveProv.success, true);
    assert.equal(pubProv.success, true);
    assert.deepEqual(liveDims.value, compiled.value.model.dimensions);
    assert.deepEqual(pubDims.value, compiled.value.model.dimensions);
    assert.deepEqual(liveProv.value, compiled.value.model.provenance);
    assert.deepEqual(pubProv.value, compiled.value.model.provenance);

    // Mutating returned values and published model views cannot corrupt cached reads.
    (liveDims.value as Record<string, number>).width = 999;
    (pubDims.value as Record<string, number>).width = 888;
    const partsMutable = compiled.value.model.parts as unknown[];
    partsMutable.splice(0, partsMutable.length);

    harness.resetCounts();
    const rereadLive = view.product("widget", { type: "dimensions" });
    const rereadPub = view.product(compiled.value, { type: "dimensions" });
    const rereadExtent = view.product(compiled.value, { type: "restExtent" });
    assert.equal(rereadLive.success, true);
    assert.equal(rereadPub.success, true);
    assert.equal(rereadExtent.success, true);
    assert.deepEqual(rereadLive.value, { width: 1 });
    assert.deepEqual(rereadPub.value, { width: 1 });
    // Unchanged live read hits cache with zero form or assembly work.
    assert.equal(executions.get("model.form") ?? 0, 0);
    assert.equal(executions.get("model.assembly") ?? 0, 0);
    assert.equal(executions.get("model.product") ?? 0, 0);
    assert.equal(services.get("model.lines") ?? 0, 0);

    // Appearance-only edit (color change) reuses cached `model.form` builds.
    harness.resetCounts();
    harness.set(
      baseModel({
        parts: [
          {
            id: "shape",
            color: "#222222",
            shape: { type: "box", width: { dimension: "width" }, height: 1, depth: 1 },
          },
        ],
      }),
    );
    const afterColor = view.product("widget", { type: "dimensions" });
    assert.equal(afterColor.success, true);
    assert.deepEqual(afterColor.value, { width: 1 });
    assert.equal(executions.get("model.form") ?? 0, 0);

    // Dimension edit invalidates and recomputes both draw and form.
    harness.resetCounts();
    harness.set(
      baseModel({
        draw: { family: "widget", units: { width: "m" }, fixed: { width: 2 } },
      }),
    );
    const afterResize = view.product("widget", { type: "dimensions" });
    assert.equal(afterResize.success, true);
    assert.deepEqual(afterResize.value, { width: 2 });
    assert.equal(executions.get("model.draw"), 1);
    assert.equal(executions.get("model.form"), 1);
  });

  test("gives every use of one form and every publication the same drawing, which nobody can change", () => {
    const form = { type: "bevel", width: { dimension: "width" }, height: 1, depth: 1, inset: 0.1 } as const;
    const harness = createCachedModelHarness();
    harness.set(baseModel({
      parts: ["left", "right"].map((id) => ({ id, shape: { type: "box", width: 1, height: 1, depth: 1 } })),
      drawings: ["left", "right"].map((part) => ({ part, form })),
    }));
    const read = () => {
      const compiled = harness.view.compile("widget");
      assert.ok(compiled.success);
      return compiled.value.model.parts.map(({ geometry }) => {
        assert.ok(geometry.type === "mesh");
        return geometry.mesh.positions;
      });
    };
    const [left, ...others] = [...read(), ...read()];
    assert.equal(others.length, 3);
    for (const other of others) assert.equal(other, left);
    assert.throws(() => left!.fill(0), TypeError);
  });

  test("names the content of a model when its key is first read, once for each publication", () => {
    const harness = createCachedModelHarness();
    harness.set(baseModel());
    vi.mocked(modelKey).mockClear();
    const first = harness.view.compile("widget");
    const again = harness.view.compile("widget");
    assert.ok(harness.view.product(first.value!, { type: "restExtent" }).success);
    assert.equal(vi.mocked(modelKey).mock.calls.length, 0);
    assert.equal(first.value!.key, again.value!.key);
    assert.equal(first.value!.key, first.value!.key);
    assert.equal(vi.mocked(modelKey).mock.calls.length, 1);

    // A copy is no publication, whatever key it states.
    const copied = harness.view.product({ ...first.value! }, { type: "restExtent" });
    assert.ok(!copied.success);
    assert.deepEqual(copied.errors.map(({ producer, kind }) => [producer, kind]), [["model.publication", "reference"]]);
  });

  test("shares model.form cache across drawn and physical non-mesh shapes and across sweeps", () => {
    const harness = createCachedModelHarness();
    const { view, executions } = harness;
    const postShape = {
      type: "extrusion" as const,
      outer: [
        { x: -0.05, y: 0 },
        { x: 0.05, y: 0 },
        { x: 0.05, y: 1 },
        { x: -0.05, y: 1 },
      ],
      holes: [
        [
          { x: -0.01, y: 0.2 },
          { x: 0.01, y: 0.2 },
          { x: 0.01, y: 0.3 },
          { x: -0.01, y: 0.3 },
        ],
        [
          { x: -0.01, y: 0.6 },
          { x: 0.01, y: 0.6 },
          { x: 0.01, y: 0.7 },
          { x: -0.01, y: 0.7 },
        ],
      ],
      depth: 0.05,
    };
    const rack = (pinY: number): IAutoMovieModelDeclaration => ({
      type: "model",
      id: "rack",
      name: "Rack",
      draw: { family: "rack", units: { pinY: "m" }, fixed: { pinY } },
      physics: { mass: 20, material: "steel" },
      parts: [
        { id: "upright-left", color: "#333333", shape: postShape },
        { id: "upright-right", color: "#333333", drawn: true, shape: postShape },
        { id: "pin", color: "#999999", shape: { type: "box", width: 0.1, height: 0.02, depth: 0.02 } },
      ],
      connections: [
        { parent: { part: null, offset: { x: -0.5 } }, child: { part: "upright-left" } },
        { parent: { part: null, offset: { x: 0.5 } }, child: { part: "upright-right" } },
        { parent: { part: null, offset: { y: { dimension: "pinY" } } }, child: { part: "pin" } },
      ],
    });

    harness.set(rack(0.25));
    const first = view.compile("rack");
    assert.equal(first.success, true);
    // Both uprights (physical + drawn) share one model.form execution; pin is the second.
    assert.equal(executions.get("model.form"), 2);

    const keys: Set<string> = new Set([first.value.key]);
    for (const pinY of [0.35, 0.45, 0.55, 0.65]) {
      harness.resetCounts();
      harness.set(rack(pinY));
      const next = view.compile("rack");
      assert.equal(next.success, true);
      // Every sweep hit reuses both the holed extrusion and box forms without recomputation.
      assert.equal(executions.get("model.form") ?? 0, 0);
      keys.add(next.value.key);
    }
    assert.equal(keys.size, 5);
  });

  test("preserves distinct physical-vs-drawn model.form execution for physical-sensitive sheet shapes", () => {
    const harness = createCachedModelHarness();
    const { view, executions } = harness;
    const sheetShape = {
      type: "sheet" as const,
      outline: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ],
    };
    harness.set({
      type: "model",
      id: "sheets",
      name: "Sheets",
      draw: { family: "sheets", units: {} },
      physics: { mass: 1, material: "fabric" },
      parts: [
        { id: "drawnSheet", drawn: true, shape: sheetShape },
        { id: "physicalSheet", shape: sheetShape },
      ],
    });
    const compiled = view.compile("sheets");
    assert.equal(executions.get("model.form"), 2);
    // Physical sheet has zero volume, so declared aggregate mass fails in model.mass.
    assert.equal(compiled.success, false);
    assert.ok(
      compiled.errors.some(
        (e) => e.producer === "model.mass" && e.segments[0] === "physics",
      ),
    );
  });

  test("keeps separate model.form executions and ordered findings for drawn vs physical mesh and nested pattern", () => {
    const harness = createCachedModelHarness();
    const { view, executions } = harness;
    const openMesh = {
      type: "mesh" as const,
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        normals: null,
        uvs: null,
        indices: [0, 1, 2],
        skin: null,
      },
    };
    const nestedPattern = {
      type: "pattern" as const,
      element: openMesh,
      rule: {
        type: "lattice" as const,
        step: { x: 0.5, y: 0, z: 0 },
        row: { x: 0, y: 0.5, z: 0 },
        fill: {
          edge: "whole" as const,
          outline: [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 1, y: 1 },
            { x: 0, y: 1 },
          ],
        },
      },
    };
    harness.set({
      type: "model",
      id: "meshAndPattern",
      name: "MeshAndPattern",
      draw: { family: "meshAndPattern", units: {} },
      physics: { mass: 1, material: "steel" },
      parts: [
        { id: "drawnMesh", drawn: true, shape: openMesh },
        { id: "physicalMesh", shape: openMesh },
        { id: "drawnPattern", drawn: true, shape: nestedPattern },
        { id: "physicalPattern", shape: nestedPattern },
      ],
    });
    const compiled = view.compile("meshAndPattern");
    assert.equal(compiled.success, false);
    // 2 distinct model.form executions for mesh (drawn vs physical) + 2 for pattern (drawn vs physical).
    assert.equal(executions.get("model.form"), 4);
    const formErrors = compiled.errors.filter((e) => e.producer === "model.form");
    assert.equal(formErrors.length, 2);
    assert.deepEqual(
      formErrors.map((e) => {
        const relative = e as unknown as IAutoMovieCompilerRegistry.IRelative<string>;
        return [
          relative.segments,
          (relative.via ?? []).map((hop) => hop.segments),
        ];
      }),
      [
        [["mesh"], [["parts", 1, "shape"]]],
        [["mesh"], [["parts", 3, "shape"], ["element"]]],
      ],
    );
  });
});
