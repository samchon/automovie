import type { IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingValue } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { jointKept } from "./jointKept";

/**
 * A thing lets its stream out by shares of the greatest flow: the act `<thing> lets out`. The last
 * share stays to the end.
 *
 * @param shares Each share and when it is reached, counted from the one before.
 */
export function letsOut(thing: string, from: IAutoMovieInstantReference, shares: letsOut.IShares): readonly IAutoMovieStagingGroup[] {
  const key = ([value, when]: letsOut.IShare): AutoMovieMotionPosture.IPlay.IKey => {
    const values: readonly [IAutoMovieStagingValue] = [{ of: "pouring", value }];
    return { when, values };
  };
  const [first, ...others] = shares;
  return [
    AutoMovieMotionPosture.play({ id: `${thing} lets out`, location: here(), from, body: thing, pace: { type: "eased" }, keys: [key(first), ...others.map(key)] }),
    jointKept(thing, "pouring", (others.at(-1) ?? first)[0], { from: at(`${thing} lets out/end`) }),
  ];
}
export namespace letsOut {
  export type IShare = readonly [share: number, when: AutoMovieMotionWhen];
  export type IShares = readonly [IShare, ...IShare[]];

  /** Color of clear water. */
  export const WATER = "#cfe3ec";

  /** Share of the time in which a stream comes, and in which it grows thin again. */
  const RAMP = 0.2;

  /** One stream that comes and ends within some seconds. */
  export function once(seconds: number): IShares {
    return [[0, 0], [1, RAMP * seconds], [1, (1 - 2 * RAMP) * seconds], [0, RAMP * seconds]];
  }

  /** The greatest flow, cubic metres each second, at which that stream carries a volume. */
  export function flow(volume: number, seconds: number): number {
    return volume / ((1 - RAMP) * seconds);
  }
}
