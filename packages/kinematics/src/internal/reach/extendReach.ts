import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ReachStep } from "./ReachStep";
import { boundLength } from "./boundLength";
import { boundPair } from "./boundPair";

/**
 * Carry the last two triangle bounds to a new centre or the terminal point.
 * The intermediate bounds stay unwidened so a branch can continue with
 * precisely the same rounding as an individual chain.
 */
export function extendReach(
  last: extendReach.IEnd,
  at: IAutoMovieVector3,
  slides: readonly Extract<ReachStep, { type: "slide" }>[],
  turns: readonly Exclude<ReachStep, { type: "slide" }>[],
): extendReach.IEnd {
  const single = boundLength(AutoMovieGeometryVector3.subtract(at, last.at), slides);
  let least = Math.max(0, single.least - last.most, last.least - single.most);
  let most = last.most + single.most;
  if (last.before && !last.slid && slides.length === 0) {
    const pair = boundPair(
      AutoMovieGeometryVector3.subtract(last.before.at, last.at),
      AutoMovieGeometryVector3.subtract(at, last.at),
      last.turns,
    );
    least =
      Math.max(least, pair.least - last.before.most, last.before.least - pair.most);
    most = Math.min(most, last.before.most + pair.most);
  }
  return {
    before: last,
    at,
    least,
    most,
    turns,
    slid: slides.length !== 0,
    length: last.length + (single.most < Infinity ? single.most : 0),
  };
}

export namespace extendReach {
  /** About four thousand roundings, as a fraction of the sum of lengths. */
  export const WIDENING: number = 1e-12;

  /** A centre with all turns about it and the bounds up to it. */
  export interface IEnd {
    readonly before: IEnd | null;
    readonly at: IAutoMovieVector3;
    readonly slid: boolean;
    readonly turns: readonly Exclude<ReachStep, { type: "slide" }>[];
    readonly least: number;
    readonly most: number;
    readonly length: number;
  }

  /** Start at the point from which reach is measured. */
  export function begin(at: IAutoMovieVector3): IEnd {
    return {
      at,
      before: null,
      slid: false,
      turns: [],
      least: 0,
      most: 0,
      length: 0,
    };
  }
}
