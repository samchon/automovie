import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IMirror } from "./IMirror";
import { mirrorVector } from "./mirrorVector";

/** The image of a frame in a mirrored one. */
export function mirrorTransform(
  mirror: IMirror,
  { position, rotation }: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: mirrorVector(mirror, position, false),
    rotation: { ...mirrorVector(mirror, rotation, true), w: rotation.w },
  };
}
