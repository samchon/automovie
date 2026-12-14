import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";


import { SupportCarryFixture } from "../../test/motions/SupportCarryFixture";
import { prepareOf } from "./prepareOf";

const { ROUNDING, bench, near } = SupportCarryFixture;

describe("prepareOf", () => {
  test("carries a point on the support through its translation and turn", () => {
    // A point 0.5 m ahead (+z) of the bench ends 0.5 m along +x after the
    // quarter turn about +y, which maps +z to +x.
    const carry: IAutoMovieMotionHumanSupportCarry.ICarry = prepareOf(
      bench(0),
      bench,
    )(2);
    near(carry.point({ x: 1, y: 0, z: 0.5 }), { x: 3.5, y: 0, z: 0 });
    assert.ok(Math.abs(carry.yaw - 90) <= ROUNDING);
  });

  test("reads the support frame once per carry and never when the caller holds it", () => {
    let reads: number = 0;
    const counted = (second: number): IAutoMovieRigidTransform => {
      ++reads;
      return bench(second);
    };
    const read = prepareOf(bench(0), counted);
    assert.equal(reads, 0);
    for (const second of [2, 0, 2, 1, 0]) read(second);
    assert.equal(reads, 5);
    for (const second of [2, 0, 2]) read(second, bench(second));
    assert.equal(reads, 5);
    near(read(2, bench(2)).point({ x: 1, y: 0, z: 0.5 }), { x: 3.5, y: 0, z: 0 });
  });
});
