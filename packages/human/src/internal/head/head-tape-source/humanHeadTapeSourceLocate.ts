import type { IAutoMovieHumanHeadTapeSource, IAutoMovieHumanHeadTapeStation } from "@automovie/interface";

import type { IHumanHeadTapeSourceLocated } from "./IHumanHeadTapeSourceLocated";
import type { IHumanHeadTapeSourceResidual } from "./IHumanHeadTapeSourceResidual";

/**
 * Safeguarded value-only plane inverse, preserving exact original anchor
 * stations.
 *
 * It keeps its own Illinois search instead of `AutoMovieEngineMath`'s bracketed
 * crossing because it stops on a different quantity and returns more: it
 * accepts the first station whose own plane residual lies within the plane's
 * allowance, and returns that reading's native source with it. The engine's
 * crossing stops on the bracket's width and returns the bracket alone, so it
 * would need one more native section read per tape node to recover the source,
 * and its station would differ.
 */
export function humanHeadTapeSourceLocate(
  plane: IAutoMovieHumanHeadTapeSource.IPlane,
  phase: number,
  readPoint: (
    station: number,
    phi: number,
  ) => IAutoMovieHumanHeadTapeStation.IValue,
): IHumanHeadTapeSourceLocated {
  if (plane.b === 0) return { station: plane.range.start };
  const angle: number =
    ((phase % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  if (angle === 0) return { station: plane.range.end };
  if (angle === Math.PI) return { station: plane.range.start };
  function residual(station: number): IHumanHeadTapeSourceResidual {
    const at: IAutoMovieHumanHeadTapeStation.IValue = readPoint(
      station,
      phase,
    );
    return {
      value: at.point[1] - plane.a - plane.b * at.point[0],
      source: at.source,
    };
  }
  let low: number = plane.range.start;
  let high: number = plane.range.end;
  let a: IHumanHeadTapeSourceResidual = residual(low);
  let b: IHumanHeadTapeSourceResidual = residual(high);
  if (a.value === 0) return { station: low, source: a.source };
  if (b.value === 0) return { station: high, source: b.source };
  if (a.value >= 0 || b.value <= 0)
    throw new Error(
      "Head tape phase does not bracket its original plane intersection",
    );
  const allowance: number =
    32 *
    Number.EPSILON *
    Math.max(
      1,
      Math.abs(plane.a),
      Math.abs(plane.front[1]),
      Math.abs(plane.back[1]),
    );
  // Illinois regula falsi (Dowell and Jarratt, BIT 11, 1971) on the sign
  // bracket: each step is the false-position point of the two ends, and an
  // end kept for a second consecutive step has its stored residual halved.
  // It replaces the former secant with a forced bisection on every fourth
  // step. Both keep the bracket and stop at the same residual allowance;
  // Illinois converges superlinearly at this simple root, so each path
  // node needs fewer native section preparations. Only the halved weight
  // differs from the true residual; every accepted station is still
  // checked on its own actual residual.
  let weightLow: number = a.value;
  let weightHigh: number = b.value;
  let kept: -1 | 0 | 1 = 0;
  for (let iteration: number = 0; iteration < 48; iteration++) {
    let middle: number =
      low - (weightLow * (high - low)) / (weightHigh - weightLow);
    if (middle <= low || middle >= high) middle = (low + high) / 2;
    if (middle <= low || middle >= high) break;
    const at: IHumanHeadTapeSourceResidual = residual(middle);
    if (Math.abs(at.value) <= allowance)
      return { station: middle, source: at.source };
    if (at.value < 0) {
      low = middle;
      a = at;
      weightLow = at.value;
      if (kept === 1) weightHigh /= 2;
      kept = 1;
    } else {
      high = middle;
      b = at;
      weightHigh = at.value;
      if (kept === -1) weightLow /= 2;
      kept = -1;
    }
  }
  if (Math.min(Math.abs(a.value), Math.abs(b.value)) <= allowance)
    return Math.abs(a.value) < Math.abs(b.value)
      ? { station: low, source: a.source }
      : { station: high, source: b.source };
  throw new Error(
    "Head tape original plane inverse did not resolve within its numerical budget",
  );
}
