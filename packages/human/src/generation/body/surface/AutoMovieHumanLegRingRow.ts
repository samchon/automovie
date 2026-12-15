import type { IAutoMovieHumanLegRingRow } from "@automovie/interface";

import { HUMAN_LEG_RING_ROW_HALF_WINDOW } from "../../../internal/leg/leg-ring-row/HUMAN_LEG_RING_ROW_HALF_WINDOW";
import { HUMAN_LEG_RING_ROW_SAMPLES } from "../../../internal/leg/leg-ring-row/HUMAN_LEG_RING_ROW_SAMPLES";
import { humanLegRingRowOf } from "../../../internal/leg/leg-ring-row/humanLegRingRowOf";

/**
 * A neighbour's ring read as a row of the leg's shape: the foot's ankle ring or
 * the trunk's crotch ring, in the section chart about the leg's centre line, as
 * the eight guides' jets, the eight sectors' fullness and the ring's taut
 * girth.
 *
 * Each guide's `(rho, rho_theta, rho_thetatheta)` is the least-squares
 * quadratic of the ring's radius over {@link HALF_WINDOW} either side of the
 * guide's angle, the same reading the landmark rows were taken with, in units
 * of the ring's girth over 2 pi. Each sector's fullness is the ring's offset
 * from the sector's bare arc (fullness 0) at the arc's middle, along the
 * chord's outward normal, where the bump `64 xi^3 (1 - xi)^3` is 1, so the
 * sector meets the ring there. The row is the ring's own shape at the
 * resolution of the leg's guides; what the eight guides cannot hold (a ring's
 * sharp corner) is the residual the section carries from the ring over the span
 * to the first landmark row.
 */
export namespace AutoMovieHumanLegRingRow {
  /**
   * Half width of the angle window a guide's jet is read over, radians (12
   * degrees, as the landmark rows).
   */
  export const HALF_WINDOW = HUMAN_LEG_RING_ROW_HALF_WINDOW;

  /** Samples of the window. */
  export const SAMPLES = HUMAN_LEG_RING_ROW_SAMPLES;

  /**
   * The row of a ring.
   *
   * @param ring The ring in the section chart about the centre line, `[x, z]`
   *   mm, closed, counter-clockwise or not.
   * @returns The guides, the fullness and the girth.
   */
  export function of(
    ring: IAutoMovieHumanLegRingRow.OfRing,
  ): IAutoMovieHumanLegRingRow.IRow {
    return humanLegRingRowOf(ring);
  }
}
