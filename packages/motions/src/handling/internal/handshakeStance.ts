import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkBones } from "../../compose/internal/prepareHumanTrunkBones";
import { prepareHumanTrunkSurfaceOf } from "../../compose/internal/prepareHumanTrunkSurfaceOf";
import { prepareStandPosture } from "../../compose/locomotion/prepareStandPosture";

/*
 * The handshake's standing shoulder and sternum offsets from one actual trunk.
 * Parameter body: The body whose stand posture fixes the approach geometry.
 * Parameter side: The shaking hand.
 * Returns: World-metre offsets from the stand law's zero floor origin and
 * heading.
 */
export function handshakeStance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanHandshake.IStance {
  const posture: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const bones: readonly IAutoMovieResolvedBone[] = prepareHumanTrunkBones({
    body,
    bones: [`${side}UpperArm`, body.surfaces.regions.sternum.bone],
  })(posture);
  const shoulder: IAutoMovieVector3 = bones[0]!.worldPosition;
  return {
    height: shoulder.y,
    sternum: prepareHumanTrunkSurfaceOf(body.surfaces.regions.sternum)(
      bones[1]!,
    ).point.z,
    shoulder: shoulder.z,
    across: Math.abs(shoulder.x),
  };
}
