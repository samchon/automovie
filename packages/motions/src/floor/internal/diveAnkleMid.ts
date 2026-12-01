import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HumanBoneGroups } from "../../posture/internal/HumanBoneGroups";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
 * The mid-point of a posture's two ankles, read from its seeded fit
 * (`resolveHumanPostureSeeded`) through the prepared feet reader.
 *
 * Part of `dive.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `ankleMid`.
 */
export function diveAnkleMid(
  prepared: diveAnkleMid.IPrepared,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
) => IAutoMovieVector3 {
  const { readAnkles, body }: diveAnkleMid.IPrepared = prepared;
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  ): IAutoMovieVector3 => {
    const read: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution(resolution);
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = readAnkles(
      resolveHumanPosture(body, posture, undefined, undefined, read, HumanBoneGroups.FEET).pose,
      read(),
    );
    const l: IAutoMovieVector3 = bones.get("leftFoot")!.worldPosition;
    const r: IAutoMovieVector3 = bones.get("rightFoot")!.worldPosition;
    return { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2, z: (l.z + r.z) / 2 };
  };
}

/*
 * The `ankleMid` of `dive.plan`, built from what that plan prepared.
 */
export namespace diveAnkleMid {
  /*
   * What `dive.plan` prepared for its `ankleMid`.
   */
  export interface IPrepared {
    /*
     * The `readAnkles` `dive.plan` prepared.
     */
    readAnkles: IHumanPoseBones;

    /*
     * The `body` `dive.plan` prepared.
     */
    body: IAutoMovieMotionHumanBody;
  }
}
