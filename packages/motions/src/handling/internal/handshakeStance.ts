import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanTrunkSurfaceOf } from "../../compose/internal/humanTrunkSurfaceOf";
import { solveHumanTrunkBones } from "../../compose/internal/solveHumanTrunkBones";
import { standPosture } from "../../compose/locomotion/stand";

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
  const posture: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const bones: readonly IAutoMovieResolvedBone[] = solveHumanTrunkBones({
    body,
    posture,
    bones: [`${side}UpperArm`, body.surfaces.regions.sternum.bone],
  });
  const shoulder: IAutoMovieVector3 = bones[0]!.worldPosition;
  return {
    height: shoulder.y,
    sternum: humanTrunkSurfaceOf(body.surfaces.regions.sternum, bones[1]!).point
      .z,
    shoulder: shoulder.z,
    across: Math.abs(shoulder.x),
  };
}
