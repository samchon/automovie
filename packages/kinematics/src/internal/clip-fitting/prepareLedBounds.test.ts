import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { orderClipLeaders } from "./orderClipLeaders";
import { prepareLedBounds } from "./prepareLedBounds";

describe("Bounds of coordinates that follow others", (): void => {
  /** The first one leads the second by a table with one steep part, and that one leads the third to three times its value. */
  const rig = { couplings: [
    { type: "table", leader: 0, follower: 1, rows: Float64Array.of(-90, 0, 9, 0, 11, 10, 90, 10) },
    { type: "table", leader: 1, follower: 2, rows: Float64Array.of(-90, -270, 90, 270) },
  ] } as unknown as IAutoMovieResolvedRig;
  const led = orderClipLeaders(rig);

  test("a part of the law out of reach changes nothing, and one within it changes by its slope", (): void => {
    const near = prepareLedBounds(rig, led, new Float64Array(3), Float64Array.of(8, 0, 0));
    assert.deepEqual([...near.radii], [8, 0, 0]);
    assert.deepEqual([...near.change(Float64Array.of(0.2, 0, 0)).first], [0.2, 0, 0]);

    const far = prepareLedBounds(rig, led, new Float64Array(3), Float64Array.of(20, 0, 0));
    assert.ok(far.radii[1]! >= 10 && far.radii[2]! >= 30);
    const { first, second } = far.change(Float64Array.of(0.2, 0, 0));
    assert.ok(Math.abs(first[1]! - 1) < 1e-12 && Math.abs(first[2]! - 3) < 1e-12, first.join());
    // A corner lies within the reach, so no second rate holds, and neither for what follows.
    assert.deepEqual([...second], [0, Infinity, Infinity]);
  });

  test("a change of 0 moves nothing even over a corner", (): void => {
    const { first, second } = prepareLedBounds(rig, led, new Float64Array(3), Float64Array.of(20, 0, 0)).change(new Float64Array(3));
    assert.deepEqual([[...first], [...second]], [[0, 0, 0], [0, 0, 0]]);
  });
});
