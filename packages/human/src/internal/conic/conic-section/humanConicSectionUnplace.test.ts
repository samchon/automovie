import type { AutoMovieVector2Tuple, IAutoMovieHumanConicSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionAlong } from "./humanConicSectionAlong";
import { humanConicSectionPlace } from "./humanConicSectionPlace";
import { humanConicSectionUnplace } from "./humanConicSectionUnplace";

describe("humanConicSectionUnplace", () => {
  test("recovers the remaining-chord share, offset and turn a placement used", () => {
    const [p0, p2]: [AutoMovieVector2Tuple, AutoMovieVector2Tuple] = [
      [1, -2],
      [7, 6],
    ];
    const previous: number = 0.3;
    const t: number = humanConicSectionAlong(previous, 0.4);
    const placed: IAutoMovieHumanConicSection.IPlaceResult = humanConicSectionPlace(p0, p2, t, -1.5, 0.7);
    const heading: number = Math.atan2(placed.tangent[1], placed.tangent[0]);
    const recovered: IAutoMovieHumanConicSection.IUnplaceResult = humanConicSectionUnplace(p0, p2, placed.point, heading, previous);
    assert.ok(Math.abs(recovered.t - t) < 1e-12);
    assert.ok(Math.abs(recovered.values[0] - 0.4) < 1e-12);
    assert.ok(Math.abs(recovered.values[1] + 1.5) < 1e-12);
    assert.ok(Math.abs(recovered.values[2] - 0.7) < 1e-12);
  });

  test("wraps the turn into (-pi, pi]", () => {
    const recovered: IAutoMovieHumanConicSection.IUnplaceResult = humanConicSectionUnplace([0, 0], [1, 0], [0.5, 0], 3 * Math.PI / 2, 0);
    assert.ok(Math.abs(recovered.values[2] + Math.PI / 2) < 1e-12);
  });

  test("keeps the share finite for a previous feature at the chord's end and a degenerate chord", () => {
    assert.equal(humanConicSectionUnplace([0, 0], [2, 0], [2, 0], 0, 1).values[0], 0);
    assert.deepEqual(humanConicSectionUnplace([1, 1], [1, 1], [1, 1], 0, 0).values, [0, 0, 0]);
  });
});
