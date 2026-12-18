import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { prepareHumanBalanceReadingPlacement } from "../../balance-reading/prepareHumanBalanceReadingPlacement";
import { prepareStandRoot } from "../../locomotion/prepareStandRoot";
import { prepareLandingDescent } from "./prepareLandingDescent";

/** The longest a landing takes to settle, seconds (`LandingController.max_settling_time`). */
const LONGEST: number = 1.8;

/**
 * The seconds from a touchdown to the stance it ends in.
 *
 * {@link prepareLandingDescent} names the source. A fall whose spring settles
 * within `max_settling_time` takes that time, and a harder one needs a stiffer
 * spring that settles sooner.
 *
 * @param body The performer's body.
 * @returns The seconds for a descent in metres per second, positive down.
 */
export function prepareFlightLandSeconds(
  body: IAutoMovieMotionHumanBody,
): (descent: number) => number {
  const height: number = prepareHumanBalanceReadingPlacement(body)({
    root: prepareStandRoot(body)(
      {
        left: {
          ...body.rest[AutoMovieCoreBoneIndex.leftFoot]!,
          y: body.measure.ankleHeight,
        },
        right: {
          ...body.rest[AutoMovieCoreBoneIndex.rightFoot]!,
          y: body.measure.ankleHeight,
        },
      },
      0,
    ),
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { ...body.relaxed, ...body.upright.joints },
    limbs: {},
  }).centre.y;
  return (descent: number): number =>
    Math.min(LONGEST, prepareLandingDescent.settling(descent, height));
}
