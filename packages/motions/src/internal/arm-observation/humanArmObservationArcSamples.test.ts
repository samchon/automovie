import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanArmObservationArcSamples } from "./humanArmObservationArcSamples";

test("samples the farthest probe until chords miss a half-turn by at most 1 mm", () => {
  const shoulder: IAutoMovieVector3 = { x: 3, y: 2, z: 1 };
  const samples = humanArmObservationArcSamples(shoulder, [
    { x: 3.5, y: 2, z: 1 },
    { x: 3, y: 2, z: 2 },
  ]);
  // An exact half-circle has length pi metres at a one-metre radius.
  const shortfall = (count: number): number =>
    Math.PI - 2 * count * Math.sin(Math.PI / (2 * count));
  assert.ok(shortfall(samples) <= 0.001);
  assert.ok(shortfall(samples - 1) > 0.001);
});
