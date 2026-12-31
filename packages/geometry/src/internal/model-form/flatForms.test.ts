import type { IAutoMovieModelShape, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelForm } from "./IModelForm";
import { modelForms } from "./modelForms";

/** A square of a side in the plane of X and Z. */
const square = (side: number, y: number): IAutoMovieVector3[] =>
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ x: (side / 2) * x!, y, z: (side / 2) * z! }));
const volume = (forms: readonly IModelForm[]): number => forms.reduce((sum, form) => sum + form.volume, 0);

/** Forms that are drawn beside one finding about a field. */
function drawnBeside(shape: IAutoMovieModelShape, field: string, reason: RegExp): readonly IModelForm[] {
  const result = modelForms({ shape, physical: true });
  assert.ok(!result.success && result.value !== null);
  assert.equal(result.errors.length, 1);
  assert.deepEqual(result.errors[0]!.segments, [field]);
  assert.match(result.errors[0]!.reason, reason);
  return result.value;
}

test("a convex loft reports two stretches occupying the same side of their common section", () => {
  const back = drawnBeside({ type: "loft", outer: [square(1, 0), square(1, 2), square(1, 1)] },
    "outer", /turns back at section 1/);
  assert.equal(back.length, 2);
  assert.equal(volume(back), 3);
  const rotated = (level: number) => square(1, level).map(({ x, y, z }) => ({ x: x + y, y: y - x, z }));
  drawnBeside({ type: "loft", outer: [rotated(0), rotated(2), rotated(1)] }, "outer", /turns back at section 1/);
  for (const outer of [
    [square(1, 2), square(1, 1), square(1, 0)],
    [square(1, 0), square(1, 1), square(1, 2).map(({ x, y, z }) => ({ x: x - 3, y, z }))],
  ]) {
    const result = modelForms({ shape: { type: "loft", outer }, physical: true });
    assert.ok(result.success);
    assert.equal(result.value.length, 2);
  }
});

test("a simple extrusion accepts either winding while a self crossing outline is reported", () => {
  const corners = square(1, 0).map(({ x, z }) => ({ x, y: z }));
  for (const outer of [corners, [...corners].reverse()]) {
    const result = modelForms({ shape: { type: "extrusion", depth: 2, outer }, physical: true });
    assert.ok(result.success);
    assert.equal(volume(result.value), 2);
  }
  const crossed = modelForms({ shape: {
    type: "extrusion", depth: 2, outer: [corners[0]!, corners[2]!, corners[1]!, corners[3]!],
  }, physical: true });
  assert.ok(!crossed.success);
  assert.deepEqual(crossed.errors.map(({ segments }) => segments), [["outer"]]);
});

describe("a form of which one piece is flat", () => {
  test("is drawn without that piece, which is named", () => {
    // The second and the third section lie in one plane.
    const loft = drawnBeside(
      { type: "loft", outer: [square(1, 0), square(1, 1), square(2, 1), square(2, 3)] }, "outer", /sections 1 and 2/);
    assert.equal(loft.length, 2);
    assert.ok(Math.abs(volume(loft) - (1 + 8)) < 1e-12);
    // The upper stretch of the rod has no radius.
    const tube = drawnBeside({ type: "tube", segments: 4, stations: [
      { y: 0, outer: 1 }, { y: 1, outer: 0 }, { y: 2, outer: 0 }] }, "stations", /between 1 m and 2 m/);
    assert.equal(tube.length, 1);
    assert.ok(Math.abs(volume(tube) - 2 / 3) < 1e-12);
  });

  test("keeps the wedge of a wall that runs out to nothing, and says nothing", () => {
    const edge = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }];
    const result = modelForms({ physical: true, shape: { type: "loft",
      outer: [edge, [{ x: 0, y: 1, z: 1 }, { x: 1, y: 1, z: 1 }]],
      inner: [edge, [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 1 }]] } });
    assert.ok(result.success);
    assert.ok(Math.abs(volume(result.value) - 0.5) < 1e-12);
  });

  test("leaves out the patch of a wall that passes through itself, and keeps the rest", () => {
    const row = (heights: readonly number[], z: number): IAutoMovieVector3[] => heights.map((y, x) => ({ x, y, z }));
    const wall = drawnBeside({ type: "loft",
      outer: [row([1, 1, 1], 0), row([1, 1, 1.5], 1)],
      inner: [row([0, 0, 0], 0), row([0, 0, 2], 1)] }, "outer", /passes through itself at section 1, corner 1/);
    assert.ok(Math.abs(volume(wall) - 1) < 1e-12);
  });

  test("has no form where every piece is flat", () => {
    for (const shape of [
      { type: "loft", outer: [square(1, 0), square(2, 0)] },
      { type: "convex", points: square(1, 0) },
      { type: "tube", segments: 4, stations: [{ y: 0, outer: 0 }, { y: 1, outer: 0 }] },
    ] satisfies IAutoMovieModelShape[]) {
      const result = modelForms({ shape, physical: true });
      assert.ok(!result.success && result.value === null);
      assert.ok(result.errors.length > 0);
    }
  });
});
