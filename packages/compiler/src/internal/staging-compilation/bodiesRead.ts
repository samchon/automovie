import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { bodiesOfFrame } from "./bodiesOfFrame";
import { isOnMass } from "./isOnMass";

/**
 * Numbers of the bodies on which the place of a frame can hang.
 *
 * A common mass counts whatever its bodies bear at a second, so it can hang on every body.
 */
export function bodiesRead(
  { bodies }: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): readonly number[] {
  return isOnMass(frame) ? [...bodies.keys()] : bodiesOfFrame(frame);
}
