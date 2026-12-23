
import type { Direction } from "./Direction";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";

/** Read the value and two phase derivatives of `rho * e_r` along a ray. */
export function polarPhase(
  at: Direction,
  radial: readonly [number, number, number],
): IAutoMovieLoftSectionPhase {
  return {
    p: [...at.p],
    t: [
      radial[1] * at.radial[0] + radial[0] * at.turn[0],
      radial[1] * at.radial[1] + radial[0] * at.turn[1],
    ],
    tt: [
      (radial[2] - radial[0]) * at.radial[0] + 2 * radial[1] * at.turn[0],
      (radial[2] - radial[0]) * at.radial[1] + 2 * radial[1] * at.turn[1],
    ],
  };
}
