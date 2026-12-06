import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";

import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareRadiusAround } from "./prepareRadiusAround";

describe("prepareRadiusAround", () => {
  test("returns the minimum swing radius across the queried azimuth arc, including wraparound and full circle", () => {
    const frame = AutoMovieEngineSwingTwistRange.humanoid(
      "leftUpperArm",
      AutoMovieEngineDefaultHumanoidRom.leftUpperArm!,
    )!;
    const minRadius = prepareRadiusAround(frame);
    const radiusAt = AutoMovieEngineSwingTwistRange.prepareRadius(frame);
    const globalMin: number = Math.min(...frame.region.table);

    // Zero extent equals exact point radius.
    for (const az of [0, 45, 90, 180, 270, 355])
      assert.ok(nclose(minRadius(az, 0), radiusAt(az), 1e-12));

    // Full-circle extent (>= 180) returns the global minimum of the table.
    assert.ok(nclose(minRadius(0, 180), globalMin, 1e-12));
    assert.ok(nclose(minRadius(123, 250), globalMin, 1e-12));

    // Expanding the arc monotonically non-increases the minimum radius.
    assert.ok(minRadius(10, 40) <= minRadius(10, 15) + 1e-12);
    assert.ok(minRadius(10, 40) >= globalMin - 1e-12);

    // Wraparound across 0 / 360 includes samples on both sides of the seam.
    const acrossSeam: number = minRadius(0, 30);
    assert.ok(acrossSeam <= radiusAt(340) + 1e-12);
    assert.ok(acrossSeam <= radiusAt(20) + 1e-12);
  });
});
