import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootPrior,
  IAutoMovieHumanFootToeLines,
} from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { HUMAN_HAND_WINDOW_PULP } from "../../hand/hand-window/HUMAN_HAND_WINDOW_PULP";
import { humanHandWindowMass } from "../../hand/hand-window/humanHandWindowMass";
import { humanFootToeTaperPrepareTaper } from "../foot-toe-taper/humanFootToeTaperPrepareTaper";

/**
 * The lines of a foot's five toes.
 *
 * @param frame The foot's frame.
 * @param heads The metatarsal heads' centres, hallux first.
 */
export function humanFootToeLinesOf(
  frame: IAutoMovieHumanFootFrame.IFrame,
  heads: readonly AutoMovieVector3Tuple[],
): IAutoMovieHumanFootToeLines.ILine[] {
  return HUMAN_FOOT_PRIOR_PRIOR.toes.map(
    (
      t: IAutoMovieHumanFootPrior.IToe,
      k: number,
    ): IAutoMovieHumanFootToeLines.ILine => {
      const profile: IAutoMovieHumanFootFrame.IToeProfile | undefined =
        frame.toeProfiles?.[k];
      const shaft: number = 0.5 * t.breadth * frame.B;
      const half: number = shaft * t.pulp;
      const head: AutoMovieVector3Tuple = heads[k]!;

      // The pad's plantar depth as the toe's span reads it: the span law's
      // plantar share at the pad and the distal pulp's fullness there, over
      // the line's plan length (the apex's height changes it by a cosine).
      const plan: AutoMovieVector3Tuple = frame.at(
        t.tip[0],
        t.tip[1],
        head[1],
      );
      const length: number = Math.hypot(
        plan[0] - head[0],
        plan[1] - head[1],
        plan[2] - head[2],
      );
      const plantar0: number =
        2 *
        half *
        t.depth *
        (1 - HUMAN_FOOT_PRIOR_PRIOR.toeDorsal) *
        humanFootToeTaperPrepareTaper(k, length, shaft, profile?.knots)(PAD * length)[1];
      const joint: number = t.joints[t.joints.length - 1]! * length;
      const middle: number = (joint + length) / 2;
      const plantar: number =
        plantar0 +
        humanHandWindowMass(
          profile?.pulp ?? HUMAN_HAND_WINDOW_PULP,
          { length: length - joint, width: half, depth: plantar0 },
          PAD * length - middle,
          0,
        );
      const y: number = head[1] + (plantar + PAD_CLEARANCE - head[1]) / PAD;

      return { head, tip: frame.at(t.tip[0], t.tip[1], y) };
    },
  );
}

/**
 * Share of a toe's line at which its distal pad rests on the floor. Convention.
 */
const PAD: number = 0.8;

/**
 * The pad's plantar skin over the floor, mm. Convention.
 */
const PAD_CLEARANCE: number = 0.5;
