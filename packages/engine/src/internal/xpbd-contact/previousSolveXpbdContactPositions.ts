import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";

/**
 * Where a body-frame offset was at the start of the step.
 */
export function previousSolveXpbdContactPositions(
  body: AutoMovieEngineXpbdBody,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  const rotation: IAutoMovieQuaternion = body.previousOrientation;
  return addVector3(
    body.previousCenter,
    rotateVectorQuaternion(rotation, offset),
  );
}
