import type {
  IAutoMovieConstructionBandEdge,
  IAutoMovieConstructionSplitSeam,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";

/*
 * A seam at an arclength share that runs at `rate` shares per radian of clock,
 * as a loop point.
 */
export function constructionSplitRealizeOnSeam(
  curve: IAutoMovieConstructionSplitSeam.ISeam,
  share: number,
  rate: number,
): IAutoMovieConstructionBandEdge.ILoopJet {
  const r: IAutoMovieConstructionSplitSeam.IPoint = curve.at(share);
  const speed: number = rate * curve.length;
  return {
    p: r.point,
    d1: AutoMovieCoreSolidVector.scale(r.tangent, speed),
    d2: AutoMovieCoreSolidVector.scale(r.bend, speed * speed),
  };
}
