import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAxisAngle } from "../rotation/quaternion";

export function environmentFrame(
  position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 }, heading: number = 0,
): IAutoMovieRigidTransform {
  return {
    position,
    rotation: prepareAxisAngle({ x: 0, y: 1, z: 0 })(heading),
  };
}
