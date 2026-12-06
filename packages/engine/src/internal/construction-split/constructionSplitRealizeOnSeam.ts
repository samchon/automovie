import type {
  IAutoMovieConstructionBandEdge,
  IAutoMovieConstructionSplitSeam,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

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
    d1: AutoMovieEngineSolidVector.scale(r.tangent, speed),
    d2: AutoMovieEngineSolidVector.scale(r.bend, speed * speed),
  };
}
