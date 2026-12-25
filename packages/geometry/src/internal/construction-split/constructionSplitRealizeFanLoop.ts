import type {
  IAutoMovieConstructionBandEdge,
} from "../../geometry/construction/IAutoMovieConstructionBandEdge";
import type {
  IAutoMovieConstructionSplitBand,
} from "../../geometry/construction/IAutoMovieConstructionSplitBand";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import { constructionPhase } from "../scalar-arithmetic/scalarArithmetic/constructionPhase";
import { constructionSplitRealizeOnRing } from "./constructionSplitRealizeOnRing";
import { constructionSplitRealizeOnSeam } from "./constructionSplitRealizeOnSeam";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/*
 * The loop of a band of a split into more than two as one curve of its clock,
 * by the law its columns are placed with
 * (`AutoMovieGeometryConstructionSplitBand.fan`): on an arc the host's ring at a phase
 * linear in the clock, on a seam the seam at an arclength share linear in the
 * clock from the fork it is read from. Two bands that read one seam from its
 * two ends read the same points.
 */
export function constructionSplitRealizeFanLoop(
  host: IAutoMovieSolidSurface,
  station: number,
  stretches: readonly IAutoMovieConstructionSplitBand.IStretch[],
  count: number,
): IAutoMovieConstructionBandEdge.Loop {
  const turn: number = 2 * Math.PI;
  const step: number = turn / count;
  return (clock: number): ReturnType<IAutoMovieConstructionBandEdge.Loop> => {
    const x: number = constructionPhase(clock, turn) / step;
    let k: number = 0;
    for (const [i, s] of stretches.entries()) {
      if (x < k + s.columns || i === stretches.length - 1) {
        const f: number = (x - k) / s.columns;
        const rate: number = 1 / (s.columns * step);
        return s.kind === "arc"
          ? constructionSplitRealizeOnRing(
              host,
              station,
              s.from + (s.to - s.from) * f,
              (s.to - s.from) * rate,
            )
          : {
              success: true,
              value: constructionSplitRealizeOnSeam(
                s.curve,
                s.forward ? f : 1 - f,
                s.forward ? rate : -rate,
              ),
            };
      }
      k += s.columns;
    }
    return refuseGeometry("construction", "the band loop has no stretch");
  };
}
