import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { shortestArcBetween } from "../../rotation/shortestArcBetween";
import { distance } from "../../vectors/vector3/distance";
import { subtract } from "../../vectors/vector3/subtract";

/** A bar's length and its frame: midway, with `+Y` from the first end on. */
export interface IModelBar {
  /** Distance between the ends, metres. */
  readonly length: number;

  /** The bar's frame in the space its ends are given in. */
  readonly frame: IAutoMovieRigidTransform;
}

/**
 * The bar between two points: midpoint, length and the least turn from `+Y`.
 *
 * Follows `mjCGeom::Compile` of MuJoCo `da8449a12f`,
 * `src/user/user_objects.cc`, which also refuses ends closer than `mjEPS`. A bar
 * straight down turns about X, as its `mjuu_z2quat` (`src/user/user_util.cc`)
 * does, so a bar across X keeps its X.
 *
 * @throws {Error} If the ends meet.
 */
export function createModelBar(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IModelBar {
  const length: number = distance(from, to);
  if (!(length >= MINIMUM_LENGTH && length < Infinity))
    throw new Error(`its ends lie ${length} m apart`);
  return {
    length,
    frame: {
      position: {
        x: (from.x + to.x) / 2,
        y: (from.y + to.y) / 2,
        z: (from.z + to.z) / 2,
      },
      rotation:
        from.x === to.x && from.z === to.z && from.y > to.y
          ? { x: 1, y: 0, z: 0, w: 0 }
          : shortestArcBetween({ x: 0, y: 1, z: 0 }, subtract(to, from)),
    },
  };
}

/** `mjEPS` of MuJoCo's `src/user/user_util.h`. */
const MINIMUM_LENGTH: number = 1e-14;
