import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanGlutealParent,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanGlutealParentTrunkOnly } from "../../internal/trunk/gluteal-parent/humanGlutealParentTrunkOnly";

/** Source-native parent chords for a gluteal footprint; no emitted skin is read. */
export namespace AutoMovieHumanGlutealParent {
  /** Read one actual trunk without inventing an unrelated leg parent. */
  export function trunkOnly(
    part: IAutoMovieViewPart,
  ): IAutoMovieResult<IAutoMovieHumanGlutealParent.IParent, IAutoMovieGeometryError, null> {
    return humanGlutealParentTrunkOnly(part);
  }
}
