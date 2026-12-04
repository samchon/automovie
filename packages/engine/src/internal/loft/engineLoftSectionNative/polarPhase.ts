import type { IAutoMovieLoftSectionPhase } from "@automovie/interface";

import type { Direction } from "./Direction";
import { admit } from "./admit";

/*
 * Exactly value/phase/phase2 of rho*er; physical source partials are not
 * required here.
 */
export function polarPhase(
  at: Direction,
  radial: readonly [number, number, number],
): IAutoMovieLoftSectionPhase {
  return admit({
    p: [...at.p],
    t: [
      radial[1] * at.radial[0] + radial[0] * at.turn[0],
      radial[1] * at.radial[1] + radial[0] * at.turn[1],
    ],
    tt: [
      (radial[2] - radial[0]) * at.radial[0] + 2 * radial[1] * at.turn[0],
      (radial[2] - radial[0]) * at.radial[1] + 2 * radial[1] * at.turn[1],
    ],
  });
}
