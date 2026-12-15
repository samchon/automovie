import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";
import { powBinary64 } from "../../binary64/binary64Operations";

/** Read the angular velocity of one aerial leg by elapsed seconds. */
export function prepareBallisticSpin(
  angular: IAutoMovieVector3,
  halflife: number,
): (t: number) => IAutoMovieVector3 {
  if (halflife === Infinity) return (): IAutoMovieVector3 => ({ ...angular });
  return (t: number): IAutoMovieVector3 =>
    AutoMovieCoreVector3.scale(angular, powBinary64(2, -t / halflife));
}
