import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanStep } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Called steps close on the first heel strike after the station arrives.
 *
 * Scenarios:
 *
 * 1. A straight station finishing before the third closing strike keeps that
 *    strike and the half-second period.
 * 2. The same station finishing after that strike adds one step and keeps the
 *    same period.
 *
 * @evidence contracts/development/common.md#meaningful-documentation A called walk changes its closing strike by one period when the station crosses that strike's time.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares both walks through Step.gait on a stored body and reads their closing events.
 * @evidence contracts/development/testing.md#independent-expectations Standing initiation takes 0.25 s and the first swing takes 0.4 s. Three and four additional half-second periods give the two expected closing seconds.
 */
export async function test_motions_actions_walk_called_station_end(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const speed: number = 0.8;
  const period: number = 0.5;
  const swing: number = 0.8;
  const to: IAutoMovieVector3 = { x: 0, y: 0, z: 1.68 };
  const gait: IAutoMovieMotionHumanWalkGait = {
    called: true,
    froude: speed ** 2 / (AutoMovieEngineGravity.STANDARD * body.measure.hipHeight),
    step: (): number => (speed * period) / body.measure.hipHeight,
    swing,
    lift: 0.05,
    arms: { shoulder: 0, elbow: 0, swing: 0 },
    lean: 0,
  };

  function lastFootfall(stationEnd: number): number | undefined {
    const context: IAutoMovieMotionHumanActionContext<
      Omit<IAutoMovieMotionHumanWalkParams, "pace">
    > = motionActionContext(body, {
      to,
      facing: { type: "yaw", yaw: 0 },
      station: {
        slot: 0,
        formation: {
          blocks: [
            {
              count: 1,
              layout: {
                kind: "line",
                files: 1,
                ranks: 1,
                spacing: { lateral: 1, depth: 1 },
              },
            },
          ],
          frame: {
            kind: "trajectory",
            samples: [
              { time: 0, x: 0, y: 0, z: 0 },
              { time: stationEnd, ...to },
            ],
          },
        },
      },
    });
    const walk: IAutoMovieMotionHumanStep.IGaitPart =
      AutoMovieMotionHumanStep.gait(context, { gait });
    return walk.events.find((event) => event.name === "lastFootfall")?.time;
  }

  const third: number = 0.25 + swing * period + 3 * period;
  const early: number | undefined = lastFootfall(third - 0.05);
  const late: number | undefined = lastFootfall(third + 0.05);
  TestValidator.predicate(
    "completion before the third strike closes there",
    early !== undefined && nclose(early, third, 1e-9),
  );
  TestValidator.predicate(
    "completion after the third strike closes one period later",
    late !== undefined && nclose(late, third + period, 1e-9),
  );
}
