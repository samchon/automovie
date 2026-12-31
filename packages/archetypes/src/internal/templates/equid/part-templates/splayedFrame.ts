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
): IStandingBodies.ITurns {
  return {
    turns: [
      { axis: "x", degrees: lean },
      { axis: "z", degrees: splay },
    ],
  };
}
