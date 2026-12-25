import type {
  IAutoMovieConstructionBandEdge,
} from "../../geometry/construction/IAutoMovieConstructionBandEdge";
import type {
  IAutoMovieConstructionSplitSeam,
} from "../../geometry/construction/IAutoMovieConstructionSplitSeam";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";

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
    d1: AutoMovieGeometrySolidVector.scale(r.tangent, speed),
    d2: AutoMovieGeometrySolidVector.scale(r.bend, speed * speed),
  };
}
