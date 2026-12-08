import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Feet as DiveFeet } from "../body-kinematics/dive/Feet";
import { prepareHumanTrunkPosePlanted } from "../trunk-pose/prepareHumanTrunkPosePlanted";
import type { IPrepared as IDiveCrouchedOnPrepared } from "./dive-crouched-on/IPrepared";

/**
 * The take-off's crouch at a ratio: a third of the way into the dive's shape,
 * the root lowered with the legs planted on the entry's feet or on the rolled
 * feet, so the knees bend under it instead of the straight legs sinking into
 * the floor.
 *
 * Part of `dive.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `crouchedOn`.
 */
export function diveCrouchedOn(
  prepared: IDiveCrouchedOnPrepared,
): (
  ratio: number,
  on?: DiveFeet,
) => IAutoMovieMotionHumanPosture {
  const {
    shape,
    ankleMid,
    ankles,
    stature,
    plant,
    body,
  }: IDiveCrouchedOnPrepared = prepared;
  const planted = prepareHumanTrunkPosePlanted(body, ["left", "right"]);
  return (
    ratio: number,
    on?: DiveFeet,
  ): IAutoMovieMotionHumanPosture => {
    const posture: IAutoMovieMotionHumanPosture = shape(ratio / 3, 0);
    const local: IAutoMovieVector3 = ankleMid(posture);
    const placed: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: {
        x: ankles.x - local.x,
        y: ankles.y - local.y - 0.05 * stature * ratio,
        z: ankles.z - local.z,
      },
    };
    return planted(on ?? plant, placed);
  };
}
