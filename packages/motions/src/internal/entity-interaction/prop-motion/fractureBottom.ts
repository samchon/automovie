import {
  AutoMovieCoreConvexFracture,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Find the lowest vertex relative to the origin at the captured attitude. */
export function fractureBottom(
  { mesh }: AutoMovieCoreConvexFracture.IShard,
  rotation: IAutoMovieRigidTransform["rotation"],
): number {
  const { positions }: AutoMovieCoreConvexFracture.IShard["mesh"] = mesh;
  let bottom: number = Infinity;
  for (let i: number = 0; i < positions.length; i += 3)
    bottom = Math.min(
      bottom,
      AutoMovieCoreQuaternion.rotateVectorY(rotation, {
        x: positions[i]!,
        y: positions[i + 1]!,
        z: positions[i + 2]!,
      }),
    );
  return bottom;
}
