import type { IAutoMoviePhysicalSupportPatch } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalBalanceAcross } from "./preparePhysicalBalanceAcross";

describe("preparePhysicalBalanceAcross", () => {
  const patch = (x: number, y: number, z: number): IAutoMoviePhysicalSupportPatch => ({
    bone: "foot",
    points: [],
    position: { x, y, z },
  });
  const centroid = { x: 1, y: 0, z: 1 };
  const across = preparePhysicalBalanceAcross(patch(2, 0, 1), centroid);

  test("reads the horizontal cosine between the offsets from the centroid", () => {
    assert.equal(across(patch(0, 5, 1)), -1);
    assert.equal(across(patch(3, -2, 1)), 1);
    assert.ok(Math.abs(across(patch(1, 0, 3))) < 1e-12);
    assert.ok(Math.abs(across(patch(2, 0, 2)) - Math.SQRT1_2) < 1e-12);
  });

  test("reads a support on the centroid as alongside", () => {
    assert.equal(across(patch(1, 4, 1)), 1);
    assert.equal(preparePhysicalBalanceAcross(patch(1, 0, 1), centroid)(patch(0, 0, 0)), 1);
  });
});
