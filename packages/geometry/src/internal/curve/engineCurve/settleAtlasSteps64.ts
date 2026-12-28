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
  let countU: number = typeof patch.stepsU === "number" ? patch.stepsU : 1;
  let countV: number = typeof patch.stepsV === "number" ? patch.stepsV : 1;
  const permitU: number | null =
    typeof patch.stepsU === "number" ? null : patch.stepsU.deviationMm / 2;
  const permitV: number | null =
    typeof patch.stepsV === "number" ? null : patch.stepsV.deviationMm / 2;
  let deviationMm: number | null = null;
  for (;;) {
    const prevU: number = countU;
    const prevV: number = countV;
    deviationMm = null;
    if (permitU !== null) {
      const { miss, rounding } = missOf(true, countU, countV);
      deviationMm = (deviationMm ?? 0) + miss;
      if (miss > Math.max(permitU, rounding)) {
        const next: number = Math.max(
          countU + 1,
          Math.ceil(countU * Math.sqrt(miss / permitU)),
        );
        if ((next + 1) * (countV + 1) > maxVertices)
          return { u: countU, v: countV, deviationMm, kept: false };
        countU = next;
      }
    }
    if (permitV !== null) {
      const { miss, rounding } = missOf(false, countV, countU);
      deviationMm = (deviationMm ?? 0) + miss;
      if (miss > Math.max(permitV, rounding)) {
        const next: number = Math.max(
          countV + 1,
          Math.ceil(countV * Math.sqrt(miss / permitV)),
        );
        if ((next + 1) * (countU + 1) > maxVertices)
          return { u: countU, v: countV, deviationMm, kept: false };
        countV = next;
      }
    }
    if (prevU === countU && prevV === countV)
      return { u: countU, v: countV, deviationMm, kept: true };
  }

  /** Largest distance from the middle of a chord to the chart along one way. */
  function missOf(
    alongU: boolean,
    along: number,
    across: number,
  ): { miss: number; rounding: number } {
    let miss: number = 0;
    let largest: number = 0;
    for (let line: number = 0; line <= across; ++line) {
      const s: number = line / across;
      const first: AutoMovieVector3Tuple = (
        alongU ? evaluate(0, s) : evaluate(s, 0)
      ).point;
      let prevX: number = first[0];
      let prevY: number = first[1];
      let prevZ: number = first[2];
      for (let k: number = 1; k <= along; ++k) {
        const tNext: number = k / along;
        const tMid: number = (k - 0.5) / along;
        const next: AutoMovieVector3Tuple = (
          alongU ? evaluate(tNext, s) : evaluate(s, tNext)
        ).point;
        const middle: AutoMovieVector3Tuple = (
          alongU ? evaluate(tMid, s) : evaluate(s, tMid)
        ).point;
        const nx: number = next[0];
        const ny: number = next[1];
        const nz: number = next[2];
        const off: number = hypotBinary64(
          middle[0] - (prevX + nx) / 2,
          middle[1] - (prevY + ny) / 2,
          middle[2] - (prevZ + nz) / 2,
        );
        miss = Math.max(miss, off);
        const ax: number = Math.abs(nx);
        const ay: number = Math.abs(ny);
        const az: number = Math.abs(nz);
        if (ax > largest) largest = ax;
        if (ay > largest) largest = ay;
        if (az > largest) largest = az;
        prevX = nx;
        prevY = ny;
        prevZ = nz;
      }
    }
    if (!(miss < Infinity)) throw new Error("Chart points must be finite");
    // A mean and a difference of two rounded coordinates, on three axes.
    return { miss, rounding: roundingBound(8, largest) };
  }
}
