import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";


import { SupportCarryFixture } from "../../test/motions/SupportCarryFixture";
import { blend } from "./blend";
import { prepareOf } from "./prepareOf";

const { ROUNDING, bench, near } = SupportCarryFixture;

describe("blend", () => {
  const still = prepareOf(bench(0), bench)(0);
  const moved = prepareOf(bench(0), bench)(2);
  const origin: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

  test("returns the exact end carries at weights zero and one", () => {
    assert.equal(blend(still, moved, origin, 0), still);
    assert.equal(blend(still, moved, origin, 1), moved);
  });

  test("interpolates the anchor and takes half the shortest turn halfway", () => {
    const half = blend(still, moved, origin, 0.5);
    near(half.point(origin), { x: 2, y: 0, z: 0 });
    assert.ok(Math.abs(half.yaw - 45) <= ROUNDING);
  });
});
