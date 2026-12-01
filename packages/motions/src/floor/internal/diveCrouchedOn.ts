import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { dive } from "./dive";
import { humanTrunkPosePlanted } from "../../compose/internal/humanTrunkPosePlanted";

/*
 * The take-off's crouch at a share: a third of the way into the dive's shape,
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
  share: number,
  on?: dive.Feet,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
) => IAutoMovieMotionHumanPosture {
  const {
    shape,
    ankleMid,
    ankles,
    stature,
    plant,
    body,
  }: diveCrouchedOn.IPrepared = prepared;
  return (
    share: number,
    on?: dive.Feet,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  ): IAutoMovieMotionHumanPosture => {
    const posture: IAutoMovieMotionHumanPosture = shape(share / 3, 0);
    const local: IAutoMovieVector3 = ankleMid(posture, resolution, projection);
    const placed: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: {
        x: ankles.x - local.x,
        y: ankles.y - local.y - 0.05 * stature * share,
        z: ankles.z - local.z,
      },
    };
    return on === undefined
      ? humanTrunkPosePlanted(body, placed, plant, ["left", "right"])
      : humanTrunkPosePlanted(body, placed, on, ["left", "right"]);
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
      resolution?: IAutoMoviePoseResolution.ISource,
      projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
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
