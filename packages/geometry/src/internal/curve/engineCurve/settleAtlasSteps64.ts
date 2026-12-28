import type {
  AutoMovieVector3Tuple,
  IAutoMovieTessellateParametricAtlas64,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import type { IAtlasSteps64 } from "./IAtlasSteps64";
import { prepareAtlasChart64 } from "./prepareAtlasChart64";

/**
 * Count the lattice intervals of one chart, along each way as stated or as few
 * as keep a permitted deviation.
 *
 * The chord of an interval is farthest from a smooth curve near its middle, and
 * that distance falls with the square of the count. Each round therefore reads
 * the middles of all intervals and raises the count by the root of what is
 * missing. Each way takes half of the deviation, since the two add up inside a
 * cell. A way ends where its deviation is kept or is the rounding of its
 * points, and both end where the lattice would hold more than the stated
 * number of vertices.
 *
 * @param evaluate The chart, whose points `prepareAtlasChart64` reads once for all rounds.
 */
export function settleAtlasSteps64(
  patch: IAutoMovieTessellateParametricAtlas64.IPatch,
  maxVertices: number,
  evaluate: IAutoMovieTessellateParametricAtlas64.IPatch["evaluate"] = prepareAtlasChart64(patch),
): IAtlasSteps64 {
  const counts: Record<Axis, number> = {
    u: typeof patch.stepsU === "number" ? patch.stepsU : 1,
    v: typeof patch.stepsV === "number" ? patch.stepsV : 1,
  };
  const permitted: Record<Axis, number | null> = {
    u: typeof patch.stepsU === "number" ? null : patch.stepsU.deviationMm / 2,
    v: typeof patch.stepsV === "number" ? null : patch.stepsV.deviationMm / 2,
  };
  let deviationMm: number | null = null;
  for (;;) {
    const before: string = `${counts.u}:${counts.v}`;
    deviationMm = null;
    for (const axis of ["u", "v"] as const) {
      const most: number | null = permitted[axis];
      if (most === null) continue;
      const { miss, rounding } = missOf(axis);
      deviationMm = (deviationMm ?? 0) + miss;
      if (miss <= Math.max(most, rounding)) continue;
      const next: number = Math.max(
        counts[axis] + 1,
        Math.ceil(counts[axis] * Math.sqrt(miss / most)),
      );
      const across: number = axis === "u" ? counts.v : counts.u;
      if ((next + 1) * (across + 1) > maxVertices)
        return { u: counts.u, v: counts.v, deviationMm, kept: false };
      counts[axis] = next;
    }
    if (before === `${counts.u}:${counts.v}`)
      return { u: counts.u, v: counts.v, deviationMm, kept: true };
  }

  /** Largest distance from the middle of a chord to the chart along one way. */
  function missOf(axis: Axis): { miss: number; rounding: number } {
    const along: number = counts[axis];
    const across: number = axis === "u" ? counts.v : counts.u;
    let miss: number = 0;
    let largest: number = 0;
    for (let line: number = 0; line <= across; ++line) {
      let previous: AutoMovieVector3Tuple = read(0, line / across);
      for (let k: number = 1; k <= along; ++k) {
        const next: AutoMovieVector3Tuple = read(k / along, line / across);
        const middle: AutoMovieVector3Tuple = read(
          (k - 0.5) / along,
          line / across,
        );
        const off: number = hypotBinary64(
          middle[0] - (previous[0] + next[0]) / 2,
          middle[1] - (previous[1] + next[1]) / 2,
          middle[2] - (previous[2] + next[2]) / 2,
        );
        miss = Math.max(miss, off);
        largest = Math.max(largest, ...next.map(Math.abs));
        previous = next;
      }
    }
    if (!(miss < Infinity)) throw new Error("Chart points must be finite");
    // A mean and a difference of two rounded coordinates, on three axes.
    return { miss, rounding: roundingBound(8, largest) };

    function read(t: number, s: number): AutoMovieVector3Tuple {
      return (axis === "u" ? evaluate(t, s) : evaluate(s, t)).point;
    }
  }
}

/** Ways across a chart, with the count that is not stated along each. */
type Axis = "u" | "v";
