import type { ILieDownPelvisPrepared } from "./ILieDownPelvisPrepared";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import {
  prepareHumanFootSockets,
} from "../../../posture/internal/prepareHumanFootSockets";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";

/*
 * The pelvis's place that keeps a standing entry's bearing sockets where they
 * are: the mean of a posture's two bearing sockets at root zero, less the
 * pelvis's offset under its heading.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The reader of the pelvis's place, at a posture and its feet's bones.
 */
export function prepareLieDownPelvis(
  prepared: ILieDownPelvisPrepared,
): (
  posed: IAutoMovieMotionHumanPosture,
  bones: IAutoMovieResolvedBones,
) => IAutoMovieVector3 {
  const { left, right }: Record<AutoMovieHumanSide, number> = prepared.bearing;
  const body: IAutoMovieMotionHumanBody = prepared.body;
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const leftSockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, "left");
  const rightSockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, "right");
  return (
    posed: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieVector3 => {
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        leftSockets(bones)[left]!.point,
        rightSockets(bones)[right]!.point,
      ),
      0.5,
    );
    // The bearing sockets' mean less the pelvis's offset, both at root zero.
    return AutoMovieEngineVector3.subtract(
      contact,
      AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(posed), rest),
    );
  };
}
