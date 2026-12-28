import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";

/**
 * A run of a round handle that stands along `+Y`, taken from any side.
 *
 * @param at Middle of the run on the handle's axis.
 * @param length Length of the run, metres.
 * @param radius Radius of the handle, metres.
 * @param turn The side that the palm lies on at rest; `-Z` when absent.
 */
export function roundGrip(
  at: IStandingBodies.Point,
  length: IStandingBodies.Measure,
  radius: IStandingBodies.Measure,
  turn: IStandingBodies.Turn = SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
): IStandingBodies.ISite {
  return {
    at,
    turn,
    surface: { type: "span", length, radius },
    holds: { turnX: { type: "open" } },
  };
}
