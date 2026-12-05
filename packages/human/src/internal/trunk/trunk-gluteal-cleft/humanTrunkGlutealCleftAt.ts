import type { IAutoMovieHumanTrunkGlutealCleft } from "@automovie/interface";
import { HUMAN_TRUNK_GLUTEAL_CLEFT_DECAY } from "./HUMAN_TRUNK_GLUTEAL_CLEFT_DECAY";
import { HUMAN_TRUNK_GLUTEAL_CLEFT_GROOVE } from "./HUMAN_TRUNK_GLUTEAL_CLEFT_GROOVE";
import { HUMAN_TRUNK_GLUTEAL_CLEFT_PULL } from "./HUMAN_TRUNK_GLUTEAL_CLEFT_PULL";
import { humanTrunkSolveJet } from "../trunk-solve/humanTrunkSolveJet";
import { humanTrunkSolvePrepareWindow } from "../trunk-solve/humanTrunkSolvePrepareWindow";


/**
 * The back's displacement toward the front at a height over the ring.
 *
 * @param rise Height over the crotch ring, mm.
 * @param depth The back depth from the widest point, mm.
 * @param cut Lateral places where the window starts to fall and has ended, mm.
 * @returns The displacement and its first and second derivatives in z, mm.
 */
export function humanTrunkGlutealCleftAt(
  rise: number,
  depth: number,
  cut: IAutoMovieHumanTrunkGlutealCleft.AtCut,
): IAutoMovieHumanTrunkGlutealCleft.AtResult {
  const up: number = Math.max(0, rise);
  const window: (z: number) => number =
    humanTrunkSolvePrepareWindow(cut[0], cut[1]);

  return humanTrunkSolveJet(
    (z: number): number =>
      HUMAN_TRUNK_GLUTEAL_CLEFT_PULL *
      depth *
      Math.exp(-up / HUMAN_TRUNK_GLUTEAL_CLEFT_DECAY) *
      Math.exp(-((z / HUMAN_TRUNK_GLUTEAL_CLEFT_GROOVE) ** 2)) *
      window(z),
  );
}
