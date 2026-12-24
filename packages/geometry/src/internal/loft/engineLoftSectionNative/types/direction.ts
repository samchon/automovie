import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewConic } from "../../../../geometry/loft/IAutoMovieViewConic";
import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import type { Direction } from "../Direction";
import { towards } from "../towards";

const cartesian = AutoMovieGeometryLoftSectionNativeOperations.cartesian;

/**
 * Read a ray's direction with exact quarter rotations.
 *
 * The native inverse has already restored its reflection.
 */
export function direction(
  ray: IAutoMovieViewConic.IRay,
): IAutoMovieResult<Direction, IAutoMovieGeometryError, null> {
  return towards(cartesian(ray));
}
