import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readFloorHeading } from "./readFloorHeading";

/** Carry a floor outline by its root's position and heading. */
export function placeConditionOutline(
  { position, rotation }: IAutoMovieRigidTransform,
  outline: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  const heading: number = readFloorHeading(rotation);
  const sine: number = Math.sin(heading);
  const cosine: number = Math.cos(heading);
  return outline.map(
    ({ x, z }: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: position.x + x * cosine + z * sine,
      y: 0,
      z: position.z - x * sine + z * cosine,
    }),
  );
}
