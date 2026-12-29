import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartSlot,
  IAutoMoviePartSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ModelIssues } from "../model-runtime/ModelIssues";
import { assemblePartModel } from "./assemblePartModel";
import { checkAssemblySlot } from "./checkAssemblySlot";
import { realizePartAppearance } from "./realizePartAppearance";

describe("checkAssemblySlot compiled surface kinds", () => {
  const check = (
    surface: IAutoMoviePartSurface["surface"],
    demanded: "point" | "line" | "patch",
  ): readonly { readonly kind: string; readonly segments: readonly (string | number)[] }[] => {
    const issues = new ModelIssues();
    const slot: IAutoMoviePartSlot = {
      demand: {
        sites: { edge: { surface: demanded } },
      },
    };
    checkAssemblySlot(
      {
        ports: new Map(),
        sites: new Map([["edge", { surface }]]),
        controls: new Map(),
        measureParts: () => [],
      },
      slot,
      {},
      {},
      ["root", "uses", "blade"],
      issues,
    );
    return issues.errors.map(({ kind, segments }) => ({ kind, segments }));
  };

  test("maps span and thick round surfaces to line and patch/rectangle/thin round/facing to patch", () => {
    const span: IAutoMoviePartSurface["surface"] = { type: "span", length: 0.2 };
    const ring: IAutoMoviePartSurface["surface"] = { type: "round", radius: 0.1, thickness: 0.01 };
    const disc: IAutoMoviePartSurface["surface"] = { type: "round", radius: 0.1 };
    const rect: IAutoMoviePartSurface["surface"] = { type: "rectangle", width: 0.2, depth: 0.1 };
    const point: IAutoMoviePartSurface["surface"] = { type: "point" };
    const facing: IAutoMoviePartSurface["surface"] = { type: "facing", within: 30 };

    assert.deepEqual(check(span, "line"), []);
    assert.deepEqual(check(span, "patch"), [
      { kind: "conflict", segments: ["root", "uses", "blade", "slot", "demand", "sites", "edge", "surface"] },
    ]);
    assert.deepEqual(check(ring, "line"), []);
    assert.deepEqual(check(ring, "patch"), [
      { kind: "conflict", segments: ["root", "uses", "blade", "slot", "demand", "sites", "edge", "surface"] },
    ]);
    assert.deepEqual(check(disc, "patch"), []);
    assert.deepEqual(check(rect, "patch"), []);
    assert.deepEqual(check(facing, "patch"), []);
    assert.deepEqual(check(point, "point"), []);
  });

  test("realizePartAppearance suppresses empty-drawing finding only when allowEmpty is set", () => {
    const frameOnly: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "ground",
      uses: {
        ground: {
          part: {
            type: "frame",
            ports: {
              base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
            },
          },
        },
      },
      joins: {},
    };
    const assembled = assemblePartModel({ id: "frame-only", root: { part: frameOnly } });
    assert.ok(assembled.value !== null);

    const strict = realizePartAppearance(assembled.value);
    assert.equal(strict.success, false);
    assert.deepEqual(
      strict.errors.map(({ producer, kind, segments }) => [producer, kind, segments]),
      [["model.drawing", "missing", ["root"]]],
    );

    const allowed = realizePartAppearance(assembled.value, { allowEmpty: true });
    assert.equal(allowed.success, true);
  });
});
