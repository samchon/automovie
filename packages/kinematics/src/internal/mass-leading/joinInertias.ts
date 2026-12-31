import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMoviePhysicsBodyParting } from "@automovie/physics";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { massCentre } from "./massCentre";

/**
 * Join the masses of some bodies to one that stands still in itself, about their common centre.
 *
 * The inertia of a body are the three columns of its angular momentum that belong to a turn of its root, so no
 * column of a joint is read. Each body adds its mass times the square of its distance.
 *
 * @param masses What the sweep of each body gave.
 */
export function joinInertias(
  masses: readonly AutoMovieKinematicsTreeSweep.IInertia[],
): AutoMoviePhysicsBodyParting.IMass {
  const { mass, centre } = massCentre(masses);
  const inertia: Float64Array = new Float64Array(6);
  const degree: number = AutoMovieGeometryMath.radians(1);
  for (const { mass: own, centre: at, turning } of masses) {
    const width: number = turning.length / 3;
    const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(at, centre);
    const far: readonly number[] = [y * y + z * z, z * z + x * x, x * x + y * y, -y * z, -z * x, -x * y];
    // A full sweep also includes the three translations before the root turns.
    const first: number = width === 3 ? 0 : 3;
    for (const [index, [row, column]] of PLACES.entries())
      inertia[index]! += turning[row * width + first + column]! / degree + own * far[index]!;
  }
  return { mass, centre, inertia };
}

/** Rows and columns of xx, yy, zz, yz, zx and xy. */
const PLACES: readonly (readonly [number, number])[] = [[0, 0], [1, 1], [2, 2], [1, 2], [2, 0], [0, 1]];
