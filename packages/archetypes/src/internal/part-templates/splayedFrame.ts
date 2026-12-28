import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "./IStandingBodies";

/**
 * Turn a thing that stands along `+Y` aside in its own plane, and then forward.
 *
 * @param lean Degrees about `+X`, which takes `+Y` toward `+Z`.
 * @param splay Degrees about `+Z` before that, which takes `+Y` toward `-X`.
 */
export function splayedFrame(
  lean: IStandingBodies.Measure,
  splay: IStandingBodies.Measure,
): IStandingBodies.Turn {
  const [ls, lc, ss, sc] = [
    M.sine(M.times(0.5, lean)),
    M.cosine(M.times(0.5, lean)),
    M.sine(M.times(0.5, splay)),
    M.cosine(M.times(0.5, splay)),
  ];
  return [M.times(ls, sc), M.times(-1, M.times(ls, ss)), M.times(lc, ss), M.times(lc, sc)];
}
