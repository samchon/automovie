import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkPosePlanted } from "../../internal/trunk-pose/prepareHumanTrunkPosePlanted";
import { dive } from "./dive";

/*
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
  prepared: diveCrouchedOn.IPrepared,
): (
  ratio: number,
  on?: dive.Feet,
) => IAutoMovieMotionHumanPosture {
  const {
    shape,
    ankleMid,
    ankles,
    stature,
    plant,
    body,
  }: diveCrouchedOn.IPrepared = prepared;
  const planted = prepareHumanTrunkPosePlanted(body, ["left", "right"]);
  return (
    ratio: number,
    on?: dive.Feet,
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

/*
 * The `crouchedOn` of `dive.plan`, built from what that plan prepared.
 */
export namespace diveCrouchedOn {
  /*
   * What `dive.plan` prepared for its `crouchedOn`.
   */
  export interface IPrepared {
    /*
     * The `shape` `dive.plan` prepared.
     */
    shape: dive.ShapeReader;

    /*
     * The `ankleMid` `dive.plan` prepared.
     */
    ankleMid: (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieVector3;

    /*
     * The `ankles` `dive.plan` prepared.
     */
    ankles: IAutoMovieVector3;

    /*
     * The `stature` `dive.plan` prepared.
     */
    stature: number;

    /*
     * Where the entry posture plants the feet.
     */
    plant: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

    /*
     * The `body` `dive.plan` prepared.
     */
    body: IAutoMovieMotionHumanBody;
  }
}
