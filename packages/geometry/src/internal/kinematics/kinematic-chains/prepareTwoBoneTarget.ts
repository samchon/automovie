import type {
  IAutoMovieTwoBoneIK,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometryTwoBoneReachOperations } from "../../../operations/AutoMovieGeometryTwoBoneReachOperations";
import { nestedPointRounding } from "../../scalar-arithmetic/nestedPointRounding";
import type { ITwoBoneSource } from "./ITwoBoneSource";
import type { ITwoBoneTarget } from "./ITwoBoneTarget";

const prepareSolveTwoBoneIK = AutoMovieGeometryTwoBoneReachOperations.prepareSolveTwoBoneIK;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Prepare a target's triangle data against one source.
 *
 * Null for a target at the root, checked before the scalar solver's length
 * and distance checks.
 */
export function prepareTwoBoneTarget(
  source: ITwoBoneSource,
): (point: IAutoMovieVector3) => ITwoBoneTarget | null {
  const solve: (distance: number) => IAutoMovieTwoBoneIK =
    prepareSolveTwoBoneIK(source.l1, source.l2);
  return (point: IAutoMovieVector3): ITwoBoneTarget | null => {
    const reach: IAutoMovieVector3 = subtract(point, source.root);
    const dist: number = length(reach);
    const rounding: number = nestedPointRounding(point, source.root);
    if (dist <= rounding) return null;
    const axis: IAutoMovieVector3 = normalize(reach);

    return {
      point,
      axis,
      slack: rounding / dist,
      lift: solve(dist).lift,
    };
  };
}
