import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartFrame,
} from "@automovie/interface";

import { PART_FRAMES } from "./PART_FRAMES";

/**
 * Construct a bound rigid part frame in metres and right-handed unit quaternion orientation.
 */
export function partFrame(
  xyz: readonly [
    IAutoMovieModelDeclaration.IBind<number, string>,
    IAutoMovieModelDeclaration.IBind<number, string>,
    IAutoMovieModelDeclaration.IBind<number, string>,
  ],
  xyzw: readonly [number, number, number, number] = PART_FRAMES.IDENTITY,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrame, string> {
  return { xyz, xyzw };
}
