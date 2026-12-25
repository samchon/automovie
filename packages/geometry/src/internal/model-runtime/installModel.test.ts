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

function createModelView(): IAutoMovieCompilerModel {
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      return (context, key) => definition.execute(context, key);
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
          if (!local || local.type !== type || local.id !== id)
            return undefined;
          const record: Record<string, unknown> = local as unknown as Record<
            string,
            unknown
          >;
          return {
            id: local.id,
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
        service(_name, fn, input) {
          return fn(input);
        },
      };
      return operation(context) as never;
    },
  };
  return bind(request);
}

function baseModel(
  overrides: Partial<IAutoMovieModelDeclaration>,
): IAutoMovieModelDeclaration {
  return {
    type: "model",
    id: "widget",
    name: "Widget",
    draw: { family: "widget", units: { width: "m" }, fixed: { width: 1 } },
    physics: null,
    parts: [{ id: "shape", shape: { type: "box", width: 1, height: 1, depth: 1 } }],
    ...overrides,
  };
}

describe("installModel product findings", () => {
  test("preserves assembly, fit, and binding findings on dimensions and provenance products", () => {
    const view: IAutoMovieCompilerModel = createModelView();

    const duplicate = view.product(
      baseModel({
        parts: [
          { id: "dup", shape: { type: "box", width: 1, height: 1, depth: 1 } },
          { id: "dup", shape: { type: "box", width: 2, height: 1, depth: 1 } },
        ],
      }),
      { type: "dimensions" },
    );
    assert.equal(duplicate.success, false);
    assert.ok(
      duplicate.errors.some(
        (error) =>
          error.producer === "model.assembly" && error.kind === "duplicate",
      ),
    );

    const missingFit = view.product(
      baseModel({
        fits: [{ parts: ["shape", "ghost"], depth: 0.01 }],
      }),
      { type: "dimensions" },
    );
    assert.equal(missingFit.success, false);
    assert.ok(
      missingFit.errors.some(
        (error) => error.producer === "model.fit" && error.kind === "reference",
      ),
    );

    const missingDim = view.product(
      baseModel({
        parts: [
          {
            id: "shape",
            shape: {
              type: "box",
              width: { dimension: "unknown" },
              height: 1,
              depth: 1,
            },
          },
        ],
      }),
      { type: "provenance" },
    );
    assert.equal(missingDim.success, false);
    assert.ok(
      missingDim.errors.some(
        (error) =>
          error.producer === "model.bind" && error.kind === "reference",
      ),
    );
  });
});
