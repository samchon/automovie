import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionPlace } from "./humanConicSectionPlace";

describe("humanConicSectionPlace", () => {
  const near = (p: readonly number[], q: readonly number[]): boolean =>
    p.every((x: number, k: number): boolean => Math.abs(x - q[k]!) < 1e-12);

  test("places a point at a chord fraction, offset to the right of travel, with its tangent turned from the chord", () => {
    // Chord from (0, 0) to (0, 4): travelling +y, right of travel is +x.
    const placed: IAutoMovieHumanConicSection.IPlaceResult = humanConicSectionPlace([0, 0], [0, 4], 0.25, 2, -Math.PI / 2);
    assert.ok(near(placed.point, [2, 1]));
    assert.ok(near(placed.tangent, [1, 0]));
  });

  test("reads a degenerate chord as a unit length, placing only the offset", () => {
    const placed: IAutoMovieHumanConicSection.IPlaceResult = humanConicSectionPlace([3, 3], [3, 3], 0.5, 1, 0);
    assert.deepEqual(placed.point, [3, 3]);
    assert.deepEqual(placed.tangent, [1, 0]);
  });
});
