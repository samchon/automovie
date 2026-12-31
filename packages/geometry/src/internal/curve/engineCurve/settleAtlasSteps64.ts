import type {
  AutoMovieVector3Tuple,
  IAutoMovieTessellateParametricAtlas64,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import { boundAtlasSteps64 } from "./boundAtlasSteps64";
import type { IAtlasSteps64 } from "./IAtlasSteps64";
import { prepareAtlasChart64 } from "./prepareAtlasChart64";

/**
 * Count the lattice intervals of one chart, along each way as stated or as few
 * as keep a permitted deviation.
 *
 * With uniform derivative bounds the interpolation remainder decides the
 * counts without point reads. Otherwise use the following sampling estimate.
 *
 * The chord of an interval is often farthest from a smooth curve near its middle, and
 * that distance falls with the square of the count. Each round therefore reads
 * the middles of all intervals and raises the count by the root of what is
 * missing. Where the middles are kept, the quarters are read too, since an
 * S-shaped line passes through the middle of its chord. Each way takes half of
 * the deviation, since the two add up inside a cell. What they leave of it must
 * hold the twist of the cells, which straight lines do not show.
 *
 * A way ends where its deviation is kept or is the rounding of its points, and
 * both end where the lattice would hold more than the stated number of
 * vertices. The samples prove nothing for a chart that oscillates between them.
 *
 * @param evaluate The chart, whose points `prepareAtlasChart64` reads once for all rounds.
 */
export function settleAtlasSteps64(
  patch: IAutoMovieTessellateParametricAtlas64.IPatch,
  maxVertices: number,
  evaluate: IAutoMovieTessellateParametricAtlas64.IPatch["evaluate"] = prepareAtlasChart64(patch),
): IAtlasSteps64 {
  if (patch.bounds !== undefined) return boundAtlasSteps64(patch, patch.bounds, maxVertices);
  let countU: number = typeof patch.stepsU === "number" ? patch.stepsU : 1;
  let countV: number = typeof patch.stepsV === "number" ? patch.stepsV : 1;
  const permitU: number | null =
    typeof patch.stepsU === "number" ? null : patch.stepsU.deviationMm / 2;
  const permitV: number | null =
    typeof patch.stepsV === "number" ? null : patch.stepsV.deviationMm / 2;
  if (permitU === null && permitV === null)
    return { u: countU, v: countV, deviationMm: null, kept: true };
  // A way with a stated count leaves its half to the other way's cells.
  const permit: number = (permitU ?? permitV!) + (permitV ?? permitU!);
  for (;;) {
    const prevU: number = countU;
    const prevV: number = countV;
    let deviationMm: number = 0;
    let rounding: number = 0;
    if (permitU !== null) {
      const way: IDeviationRead = missOf(true, countU, countV, permitU);
      deviationMm += way.miss;
      rounding += way.rounding;
      if (way.miss > Math.max(permitU, way.rounding)) {
        const next: number = raise(countU, Math.sqrt(way.miss / permitU));
        if ((next + 1) * (countV + 1) > maxVertices)
          return { u: countU, v: countV, deviationMm, kept: false };
        countU = next;
      }
    }
    if (permitV !== null) {
      const way: IDeviationRead = missOf(false, countV, countU, permitV);
      deviationMm += way.miss;
      rounding += way.rounding;
      if (way.miss > Math.max(permitV, way.rounding)) {
        const next: number = raise(countV, Math.sqrt(way.miss / permitV));
        if ((next + 1) * (countU + 1) > maxVertices)
          return { u: countU, v: countV, deviationMm, kept: false };
        countV = next;
      }
    }
    if (prevU !== countU || prevV !== countV) continue;
    const twist: IDeviationRead = twistOf(countU, countV);
    deviationMm += twist.miss;
    rounding += twist.rounding;
    if (deviationMm > Math.max(permit, rounding)) {
      // The twist falls with the count of cells, so two open ways share its excess.
      const excess: number = deviationMm / permit;
      const share: number =
        permitU !== null && permitV !== null ? Math.sqrt(excess) : excess;
      const nextU: number = permitU === null ? countU : raise(countU, share);
      const nextV: number = permitV === null ? countV : raise(countV, share);
      if ((nextU + 1) * (nextV + 1) > maxVertices)
        return { u: countU, v: countV, deviationMm, kept: false };
      countU = nextU;
      countV = nextV;
      continue;
    }
    return { u: countU, v: countV, deviationMm, kept: true };
  }

  /** Largest distance from the middles and quarters of the chords to the chart along one way. */
  function missOf(
    alongU: boolean,
    along: number,
    across: number,
    permitted: number,
  ): IDeviationRead {
    let miss: number = 0;
    let largest: number = 0;
    for (let line: number = 0; line <= across; ++line)
      walk(line / across, [0.5]);
    // Reading differences of three rounded coordinates, on three axes.
    const rounding: number = roundingBound(8, largest);
    if (miss <= Math.max(permitted, rounding))
      for (let line: number = 0; line <= across; ++line)
        walk(line / across, [0.25, 0.75]);
    // Detects overflow of this code's own distances, not an invalid chart.
    if (miss === Infinity) throw new Error("Chart points must be finite");
    return { miss, rounding };

    /** Read one line of chords at the given shares of each chord. */
    function walk(s: number, shares: readonly number[]): void {
      const first: AutoMovieVector3Tuple = read(0, s);
      let prevX: number = first[0];
      let prevY: number = first[1];
      let prevZ: number = first[2];
      largest = Math.max(
        largest,
        Math.abs(prevX),
        Math.abs(prevY),
        Math.abs(prevZ),
      );
      for (let k: number = 1; k <= along; ++k) {
        const next: AutoMovieVector3Tuple = read(k / along, s);
        const nx: number = next[0];
        const ny: number = next[1];
        const nz: number = next[2];
        for (const share of shares) {
          const rest: number = 1 - share;
          const point: AutoMovieVector3Tuple = read((k - rest) / along, s);
          // Each end is scaled before the sum, which therefore cannot overflow.
          miss = Math.max(
            miss,
            hypotBinary64(
              point[0] - (rest * prevX + share * nx),
              point[1] - (rest * prevY + share * ny),
              point[2] - (rest * prevZ + share * nz),
            ),
          );
        }
        largest = Math.max(largest, Math.abs(nx), Math.abs(ny), Math.abs(nz));
        prevX = nx;
        prevY = ny;
        prevZ = nz;
      }
    }

    function read(t: number, s: number): AutoMovieVector3Tuple {
      return (alongU ? evaluate(t, s) : evaluate(s, t)).point;
    }
  }

  /**
   * Largest distance between the diagonal of a cell and the bilinear patch of
   * its corners, a quarter of their alternating sum.
   *
   * The ways have read every corner already.
   */
  function twistOf(u: number, v: number): IDeviationRead {
    let miss: number = 0;
    let largest: number = 0;
    let below: Float64Array = row(0);
    for (let y: number = 1; y <= v; ++y) {
      const above: Float64Array = row(y);
      for (let at: number = 0; at < 3 * u; at += 3)
        miss = Math.max(
          miss,
          hypotBinary64(
            alternate(below, above, at),
            alternate(below, above, at + 1),
            alternate(below, above, at + 2),
          ),
        );
      below = above;
    }
    // Detects overflow of this code's own distance, not an invalid chart.
    if (miss === Infinity) throw new Error("Chart points must be finite");
    return { miss, rounding: roundingBound(8, largest) };

    /** A quarter of each corner coordinate along one line, so that four of them cannot overflow. */
    function row(y: number): Float64Array {
      const quarters: Float64Array = new Float64Array(3 * (u + 1));
      for (let x: number = 0; x <= u; ++x) {
        const point: AutoMovieVector3Tuple = evaluate(x / u, y / v).point;
        for (let axis: number = 0; axis < 3; ++axis) {
          const value: number = point[axis]!;
          quarters[3 * x + axis] = 0.25 * value;
          largest = Math.max(largest, Math.abs(value));
        }
      }
      return quarters;
    }
  }
}

/** A deviation read from the points of a chart, with the rounding that it can carry. */
interface IDeviationRead {
  /** Largest distance, millimetres. */
  readonly miss: number;

  /** Rounding left in it, millimetres. */
  readonly rounding: number;
}

/** Alternating sum of a cell's four corners in one coordinate. */
function alternate(
  below: Float64Array,
  above: Float64Array,
  at: number,
): number {
  return below[at]! - below[at + 3]! + (above[at + 3]! - above[at]!);
}

/** Raise a count by a factor, always by at least one. */
function raise(count: number, factor: number): number {
  return Math.max(count + 1, Math.ceil(count * factor));
}
