import type {
  IAutoMovieConstructionSplitSeam,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import type { IRoundSplitBandFork } from "../solid-construction/IRoundSplitBandFork";
import type { Loop } from "../solid-construction/Loop";
import { constructionSplitRealizeOnRing } from "./constructionSplitRealizeOnRing";
import { constructionSplitRealizeOnSeam } from "./constructionSplitRealizeOnSeam";

/*
 * The loop of a band of a split in two as one curve of its clock, by the law
 * its columns are placed with (`AutoMovieEngineConstructionSplitBand.create`): over
 * the first half turn the host's arc at a phase linear in the clock, over the
 * second the seam at an arclength share linear in the clock from the arc's end
 * back to its start.
 */
export function constructionSplitRealizeChordLoop(
  host: IAutoMovieSolidSurface,
  station: number,
  arc: [number, number],
  curve: IAutoMovieConstructionSplitSeam.ISeam,
): { at: Loop; forks: readonly IRoundSplitBandFork[] } {
  const turn: number = 2 * Math.PI;
  const [alpha, beta]: [number, number] = arc;
  const far = (phase: number): number =>
    AutoMovieEngineSolidVector.norm(
      AutoMovieEngineSolidVector.sub(curve.ends[0], host.jet(station, phase).p),
    );
  const reversed: boolean = far(beta) > far(alpha);
  const hostRate: number = (beta - alpha) / Math.PI;
  const seamRate: number = (reversed ? -1 : 1) / Math.PI;
  const at: Loop = (clock) => {
    const x: number = (((clock % turn) + turn) % turn) / Math.PI;
    if (x <= 1)
      return constructionSplitRealizeOnRing(host, station, alpha + (beta - alpha) * x, hostRate);
    return constructionSplitRealizeOnSeam(
      curve,
      reversed ? 2 - x : x - 1,
      seamRate,
    );
  };
  const forks: readonly IRoundSplitBandFork[] = [
    {
      clock: 0,
      before: constructionSplitRealizeOnSeam(curve, reversed ? 0 : 1, seamRate),
      after: constructionSplitRealizeOnRing(host, station, alpha, hostRate),
      rightAtKnot: true,
    },
    {
      clock: Math.PI,
      before: constructionSplitRealizeOnRing(host, station, beta, hostRate),
      after: constructionSplitRealizeOnSeam(curve, reversed ? 1 : 0, seamRate),
      rightAtKnot: false,
    },
  ];
  return { at, forks };
}
