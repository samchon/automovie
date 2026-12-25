import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { installModel } from "./installModel";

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
});
