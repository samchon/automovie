import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareHumanColliderMinima } from "../../posture/internal/prepareHumanColliderMinima";

/*
 * Prepare the workout's floor penetration over its observed colliders: how far
 * the lowest of them sinks under the floor, zero when none does. The body stays
 * unchanged for the plan; each read resolves and measures its current complete
 * posture.
 * Parameter body: The unchanged body and its neutral collider owner.
 * Parameter requested: The collider bone names this floor observation reads.
 * Returns: A current-posture reader of penetration in metres, optionally
 * borrowing exact FK and genuine ROM metadata only during that synchronous
 * read.
 */
export function workoutFloorClearance(
  body: IAutoMovieMotionHumanBody,
  requested: ReadonlySet<AutoMovieHumanoidBone>,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number {
  const frames: IHumanPoseBones = preparePoseBones(
    body,
    requested,
  );
  const minimum: ReturnType<typeof prepareHumanColliderMinima> =
    prepareHumanColliderMinima(body, [requested]);
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): number => {
    const read: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution(resolution);
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = frames(
      resolveHumanPosture(body, posture, undefined, undefined, read).pose,
      read(),
    );
    return -Math.min(0, minimum(bones)[0]!);
  };
}
