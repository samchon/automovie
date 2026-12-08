import type { IAutoMovieHumanTrunkInguinalFold } from "@automovie/interface";

import { humanTrunkSolveJet } from "../trunk-solve/humanTrunkSolveJet";
import { humanTrunkSolvePrepareWindow } from "../trunk-solve/humanTrunkSolvePrepareWindow";
import { HUMAN_TRUNK_INGUINAL_FOLD_DECAY } from "./HUMAN_TRUNK_INGUINAL_FOLD_DECAY";
import { HUMAN_TRUNK_INGUINAL_FOLD_PULL } from "./HUMAN_TRUNK_INGUINAL_FOLD_PULL";

/**
 * The front's displacement toward the back at a height over the ring.
 *
 * @param rise Height over the crotch ring, mm.
 * @param depth The front depth from the widest point, mm.
 * @param soft The fold's softness, mm.
 * @param cut Lateral places where the window starts to fall and has ended, mm.
 * @returns The displacement and its first and second derivatives in z, mm.
 */
export function humanTrunkInguinalFoldAt(
  rise: number,
  depth: number,
  soft: number,
  cut: IAutoMovieHumanTrunkInguinalFold.AtCut,
): IAutoMovieHumanTrunkInguinalFold.AtResult {
  const up: number = Math.max(0, rise);
  const window: (z: number) => number =
    humanTrunkSolvePrepareWindow(cut[0], cut[1]);

  return humanTrunkSolveJet((z: number): number => {
    // The flat core's edge runs out at 45 degrees as the height rises.
    const away: number = Math.hypot(z, soft) - soft - up;
    const across: number = (Math.hypot(away, soft) + away) / 2;

    return (
      HUMAN_TRUNK_INGUINAL_FOLD_PULL *
      depth *
      Math.exp(-up / HUMAN_TRUNK_INGUINAL_FOLD_DECAY) *
      Math.exp(-across / HUMAN_TRUNK_INGUINAL_FOLD_DECAY) *
      window(z)
    );
  });
}
