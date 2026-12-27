import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "./IStandingBodies";

/** One turn after another about the axes of the same frame: `first`, and then `then`. */
export function composedTurn(
  then: IStandingBodies.Turn,
  first: IStandingBodies.Turn,
): IStandingBodies.Turn {
  const [ax, ay, az, aw] = then;
  const [bx, by, bz, bw] = first;
  const sum = (
    a: Pair, b: Pair, c: Pair, less: Pair,
  ): IStandingBodies.Measure =>
    M.less(M.plus(M.times(...a), M.times(...b), M.times(...c)), M.times(...less));
  return [
    sum([aw, bx], [ax, bw], [ay, bz], [az, by]),
    sum([aw, by], [ay, bw], [az, bx], [ax, bz]),
    sum([aw, bz], [az, bw], [ax, by], [ay, bx]),
    M.less(
      M.less(M.times(aw, bw), M.times(ax, bx)),
      M.plus(M.times(ay, by), M.times(az, bz)),
    ),
  ];
}

type Pair = readonly [IStandingBodies.Measure, IStandingBodies.Measure];
