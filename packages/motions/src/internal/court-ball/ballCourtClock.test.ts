import type { IAutoMovieMotionHumanBallSport } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { ballCourtClock } from "./ballCourtClock";

describe("ballCourtClock", () => {
  test("lays out prepare, zero-length ready, attack, 0.22 s stroke, 0.85 s hold and 0.34 s relax while keeping preparation silent", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext<IAutoMovieMotionHumanBallSport.IParams>(body, {
      sport: "basketball",
      action: "chestPass",
    });
    const phases = ballCourtClock(context, { prepare: 0.4, attack: 0.3 });

    // 0.4 + 0 + 0.3 + 0.22 + 0.85 + 0.34 = 2.11 s.
    assert.ok(Math.abs(phases.end - 2.11) <= 1e-12);
    assert.ok(Math.abs(phases.time("ready") - 0.4) <= 1e-12);
    assert.ok(Math.abs(phases.time("strokeStart") - 0.4) <= 1e-12);
    assert.ok(Math.abs(phases.time("stroke") - 0.7) <= 1e-12);
    assert.ok(Math.abs(phases.time("strokeEnd") - 0.92) <= 1e-12);
    assert.ok(Math.abs(phases.time("relax") - 1.77) <= 1e-12);
    assert.deepEqual(
      phases.events().map((e) => e.name),
      ["ready", "strokeStart", "stroke", "strokeEnd", "relax"],
    );
  });
});
