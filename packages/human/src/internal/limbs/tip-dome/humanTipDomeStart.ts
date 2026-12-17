import type { IHumanTipDomeStart } from "./IHumanTipDomeStart";

/**
 * Solve the half-ellipsoid dome start station `from in [least, pole)` satisfying
 * `pole - from = share * reach(from)`.
 *
 * Mathematical basis (`Derived`):
 * - Evaluates the continuous residual `g(s) = pole - s - share * reach(s)`.
 * - At `s = pole`, `g(pole) = -share * reach(pole) < 0` for positive reach.
 * - When `g(least) <= 0`, the remaining path length is shorter than the
 *   requested dome proportion, so `{ from: least, held: true }` is returned
 *   explicitly without hiding the clamp.
 * - Otherwise `g(least) > 0 > g(pole)` brackets a sign change; bisection for
 *   `halvings` steps (default 60, reducing a 100 mm span below double precision)
 *   converges deterministically to the unique root wherever `reach'(s) < 1 / share`.
 */
export function humanTipDomeStart(
  reach: (station: number) => number,
  pole: number,
  share: number,
  least: number,
  halvings: number = DEFAULT_HALVINGS,
): IHumanTipDomeStart {
  if (!Number.isFinite(share) || share <= 0)
    throw new Error("tip dome: the share must be positive");
  if (!Number.isFinite(pole) || !Number.isFinite(least) || pole <= least)
    throw new Error("tip dome: the pole must lie past the earliest start");
  if (!Number.isSafeInteger(halvings) || halvings < 1)
    throw new Error("tip dome: halvings must be a positive integer");

  function gap(station: number): number {
    const r: number = reach(station);
    if (!Number.isFinite(r) || r <= 0)
      throw new Error(
        "tip dome: the reach at " + station + " mm is not positive",
      );
    const residual: number = pole - station - share * r;
    if (!Number.isFinite(residual))
      throw new Error("tip dome: axial residual must be finite");
    return residual;
  }

  if (gap(least) <= 0) return { from: least, held: true };

  let low: number = least;
  let high: number = pole;
  for (let k: number = 0; k < halvings; ++k) {
    const middle: number = low / 2 + high / 2;
    if (middle === low || middle === high) return { from: middle, held: false };
    if (gap(middle) > 0) low = middle;
    else high = middle;
  }
  return { from: low / 2 + high / 2, held: false };
}

const DEFAULT_HALVINGS: number = 60;
