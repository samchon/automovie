import type { IAutoMovieMotionContactFreedom, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { humanContactFreedomResidual } from "./humanContactFreedomResidual";

const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** The dot product. */
function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

test("holds every direction for no freedom and none for a cone or a rolling sphere", () => {
  assert.equal(humanContactFreedomResidual(undefined), undefined);
  assert.equal(humanContactFreedomResidual({ type: "fixed" }), undefined);
  assert.deepEqual(humanContactFreedomResidual({ type: "cone", axis: Z, from: 20, to: 60 }), []);
  assert.deepEqual(
    humanContactFreedomResidual({ type: "sphere", normal: Y, round: { radius: 0.1, band: 30 } }),
    [],
  );
});

test("holds only the unit direction to a ring's centre and the unit normal of a hook's bar and hand", () => {
  assert.deepEqual(
    humanContactFreedomResidual({ type: "ring", axis: Z, inward: { x: 0, y: -2, z: 0 }, radius: 0.19 }),
    [{ x: 0, y: -1, z: 0 }],
  );
  // The bar along Z and the hand across along Y leave X held.
  assert.deepEqual(
    humanContactFreedomResidual({ type: "hook", axis: Z, across: { x: 0, y: 3, z: 0 }, diagonal: 15 }),
    [{ x: -1, y: 0, z: 0 }],
  );
});

test("holds two unit directions across a free axis", () => {
  const cases: [IAutoMovieMotionContactFreedom, IAutoMovieVector3][] = [
    [{ type: "slab", normal: Y }, Y],
    [{ type: "cylinder", axis: Z }, Z],
    [{ type: "sphere", normal: Y }, Y],
  ];
  for (const [freedom, free] of cases) {
    const held: readonly IAutoMovieVector3[] = humanContactFreedomResidual(freedom)!;
    assert.equal(held.length, 2);
    for (const direction of held) {
      assert.ok(Math.abs(dot(direction, direction) - 1) < 1e-12);
      assert.ok(Math.abs(dot(direction, free)) < 1e-12);
    }
    assert.ok(Math.abs(dot(held[0]!, held[1]!)) < 1e-12);
  }
});
