import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanArmSwingPrecision } from "./humanArmSwingPrecision";

test("turns the film's jump tolerance at the fingertip into shoulder degrees", () => {
  // A 1 m lever: the arc of one jump tolerance subtends jump radians.
  assert.equal(
    humanArmSwingPrecision({ measure: { upperArm: 0.5, forearm: 0.25, hand: 0.25 } }),
    AutoMovieEngineFilmTolerance.JUMP * (180 / Math.PI),
  );
});

test("halves for a lever twice as long", () => {
  const short: number = humanArmSwingPrecision({
    measure: { upperArm: 0.5, forearm: 0.25, hand: 0.25 },
  });
  const long: number = humanArmSwingPrecision({
    measure: { upperArm: 1, forearm: 0.5, hand: 0.5 },
  });
  assert.ok(Math.abs(long - short / 2) <= 1e-15 * short);
});
