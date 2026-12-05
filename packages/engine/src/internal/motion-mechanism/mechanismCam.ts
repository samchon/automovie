import type { IAutoMovieJointCouplingTable, IAutoMovieJointCoupling } from "@automovie/interface";
import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { selectMotionKnots, type MotionKnotSegment } from "../keyframes/selectMotionKnots";

/**
 * Couples a follower to a turning cam by its lift over one turn.
 */
export function mechanismCam(
  leader: string,
  lift: (degrees: number) => number,
  tolerance: number,
): IAutoMovieJointCouplingTable {
  // The lift is read on a grid at the film's angle resolution over one
  // turn, and the table keeps only the knots its linear interpolation
  // needs to stay within the tolerance at every grid sample
  // (Ramer-Douglas-Peucker subdivision as AutoKnots, Vitenti et al. 2024,
  // asks, through selectMotionKnots).
  const count: number =
    Math.round(360 / AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE) + 1;
  const degrees: number[] = [];
  const values: number[] = [];
  for (let i: number = 0; i < count; ++i) {
    const turn: number = (360 * i) / (count - 1);
    degrees.push(turn);
    values.push(lift(turn));
  }
  const knots: number[] = selectMotionKnots(
    count,
    [],
    (from: number, to: number): MotionKnotSegment => {
      const span: number = to - from;
      const base: number = values[from]!;
      const rise: number = values[to]! - base;
      return (sample: number): number => {
        const u: number = (sample - from) / span;
        return Math.abs(values[sample]! - (base + u * rise)) / tolerance;
      };
    },
  );
  return {
    type: "table",
    leader,
    points: knots.map(
      (knot: number): IAutoMovieJointCoupling.IPoint => ({
        leader: degrees[knot]!,
        follower: values[knot]!,
      }),
    ),
  };
}
