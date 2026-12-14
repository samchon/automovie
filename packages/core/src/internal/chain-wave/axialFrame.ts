import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { identity } from "../rotation/quaternion/identity";

/** An unturned link frame at a station on the chain's local Z axis. */
export function axialFrame(z: number): IAutoMovieRigidTransform {
  return {
    position: { x: 0, y: 0, z },
    rotation: identity(),
  };
}
