import { AutoMovieEngineGravity, AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { motionHumanBody } from "../../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { readStaggerPendulumFrequency } from "./readStaggerPendulumFrequency";

test("is the inverted-pendulum frequency sqrt(g / l) of the body's pendulum", () => {
  for (const name of ["f-small", "m-average", "m-tall"] as const) {
    const body: IAutoMovieMotionHumanBody = motionHumanBody(name);
    const w: number = readStaggerPendulumFrequency(body);
    const length: number =
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      );
    assert.ok(Math.abs(w * w * length - AutoMovieEngineGravity.STANDARD) < 1e-12, name);
  }
});

test("scales with the inverse square root of hip height", () => {
  const small: IAutoMovieMotionHumanBody = motionHumanBody("f-small");
  const tall: IAutoMovieMotionHumanBody = motionHumanBody("m-tall");
  const ratio: number =
    readStaggerPendulumFrequency(small) / readStaggerPendulumFrequency(tall);
  assert.ok(
    Math.abs(ratio - Math.sqrt(tall.measure.hipHeight / small.measure.hipHeight)) < 1e-12,
  );
  assert.ok(ratio > 1);
});
