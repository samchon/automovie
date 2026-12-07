import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { WALK_FROUDE } from "../gait-admission/WALK_FROUDE";
import { humanTravelLeafWalkGaitFor } from "./humanTravelLeafWalkGaitFor";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("humanTravelLeafWalkGaitFor", () => {
  test("returns normal cruise gait for non-positive or at-or-above-cruise speeds and scales Froude and period smoothly for slow speeds", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const l: number = body.measure.hipHeight;
    const g: number = AutoMovieEngineGravity.STANDARD;
    const cruise: number = Math.sqrt(WALK_FROUDE.normal * g * l);

    const atZero = humanTravelLeafWalkGaitFor(body, 0);
    const atCruise = humanTravelLeafWalkGaitFor(body, cruise);
    const aboveCruise = humanTravelLeafWalkGaitFor(body, cruise + 0.5);
    assert.ok(nclose(atZero.gait.froude, WALK_FROUDE.normal, 1e-12));
    assert.ok(nclose(atCruise.period, aboveCruise.period, 1e-12));

    // Slower speeds yield lower Froude numbers (v^2 / (g*l)), longer step periods, and shorter steps (v^0.577).
    const slow = humanTravelLeafWalkGaitFor(body, 0.5);
    const verySlow = humanTravelLeafWalkGaitFor(body, 0.25);
    assert.ok(nclose(slow.gait.froude, (0.5 * 0.5) / (g * l), 1e-12));
    assert.ok(verySlow.period > slow.period);
    assert.ok(slow.period > atCruise.period);
    assert.ok(verySlow.gait.step(verySlow.gait.froude) < slow.gait.step(slow.gait.froude));
    // Swing share decreases as double-support stretches at very slow speeds.
    assert.ok(verySlow.gait.swing <= slow.gait.swing + 1e-12);
  });
});
