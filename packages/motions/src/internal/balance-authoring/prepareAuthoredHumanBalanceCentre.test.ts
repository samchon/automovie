import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanBalance, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareAuthoredHumanBalanceCentre } from "./prepareAuthoredHumanBalanceCentre";

describe("prepareAuthoredHumanBalanceCentre", () => {
  test("coincides extrapolated and static centres at rest and offsets horizontally by v / omega in motion", async () => {
    const context = motionActionContext(await humanFixtureBody("m-average"), {});
    const posture = context.entry.posture;
    const centreOf = prepareAuthoredHumanBalanceCentre(context);

    const rest: IAutoMovieMotionHumanBalance.ICentred = centreOf({ posture });
    assert.ok(rest.omega > 0);
    assert.deepEqual(rest.extrapolated, rest.centre);
    // On a flat floor (y ~ 0), omega = sqrt(g / h) implies h = g / omega^2 is near centre.y.
    const pendulumLength: number = AutoMovieEngineGravity.STANDARD / (rest.omega * rest.omega);
    assert.ok(Math.abs(pendulumLength - rest.centre.y) <= 0.02);

    const velocity: IAutoMovieVector3 = { x: 0.4, y: 1.1, z: -0.6 };
    const moving: IAutoMovieMotionHumanBalance.ICentred = centreOf({ posture, velocity });
    assert.equal(moving.omega, rest.omega);
    assert.ok(Math.abs(moving.extrapolated.x - (rest.centre.x + 0.4 / rest.omega)) <= 1e-12);
    assert.equal(moving.extrapolated.y, rest.centre.y);
    assert.ok(Math.abs(moving.extrapolated.z - (rest.centre.z - 0.6 / rest.omega)) <= 1e-12);
  });
});
