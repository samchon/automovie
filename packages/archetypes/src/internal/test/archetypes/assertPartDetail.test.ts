import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { assertObjectPart } from "../parts/assertObjectPart";
import { assertHighDetailKeeps } from "./assertHighDetailKeeps";
import { assertPartDetail } from "./assertPartDetail";
import { assertPartDualDetail } from "./assertPartDualDetail";

function block(height?: number): IAutoMoviePartLeaf {
  return A.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.2 },
      weight: { type: "measured", kg: 1 },
      material: "wood",
      color: "#997733",
    },
    ports: {
      base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
    },
    ...(height === undefined ? {} : {
      drawing: {
        type: "revolve" as const,
        profile: [
          { x: 0.08, y: -height / 2 },
          { x: 0.1, y: 0 },
          { x: 0.08, y: height / 2 },
        ],
      },
    }),
  });
}

function component(height: number): IAutoMoviePartAssembly {
  return A.assemble({
    base: "body",
    uses: { body: A.use(block(height)) },
    ports: { base: A.ref("body", "base") },
    joins: {},
  });
}

test("rejects a taller drawing even when the physical extent is unchanged", () => {
  assertHighDetailKeeps({ fitted: component(0.1) });
  assert.throws(() => assertHighDetailKeeps({ stretched: component(0.2) }), /drawn .* min y/);
});

test("rejects identical root leaves with different low and high model ids", () => {
  assertPartDetail(block(0.1));
  assert.throws(() => assertPartDetail(block()), /richer geometry/);
  assert.throws(() => assertPartDetail(block(0.2)), /drawn .* min y/);
});

test("measures the dressed object even when both physical models have the expected foot", () => {
  const expected = { kg: 1, foot: -0.05, size: [0.2, 0.1, 0.2] } as const;
  assertObjectPart(component(0.1), expected);
  assert.throws(() => assertObjectPart(component(0.2), expected), /drawn .* min y/);
});

test("registers one pair of models per part in the dual detail check", () => {
  for (const count of [2, 4]) {
    let reads = 0;
    const parts: Record<string, IAutoMoviePartAssembly> = {};
    for (let i = 0; i < count; ++i) {
      const part = component(0.1);
      Object.defineProperty(parts, `sample${i}`, {
        enumerable: true,
        get: () => {
          ++reads;
          return part;
        },
      });
    }
    assertPartDualDetail(parts);
    assert.equal(reads, count);
  }
});
