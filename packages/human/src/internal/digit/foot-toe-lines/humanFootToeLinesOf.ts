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
 * The lines of a foot's five toes, each from its metatarsal head's centre to
 * its apex. A toe without an observed profile runs through the middle of its
 * distal pad as MakeHuman's average young woman's and man's toes do
 * (`convertHumanBodyShape`); an observed profile rests its own distal pad on
 * the floor instead.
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
      const head: AutoMovieVector3Tuple = heads[k]!;
      const plan: AutoMovieVector3Tuple = frame.at(t.tip[0], t.tip[1], head[1]);
      const profile: IAutoMovieHumanFootFrame.IToeProfile | undefined =
        frame.toeProfiles?.[k];
      if (profile !== undefined)
        return { head, tip: frame.at(t.tip[0], t.tip[1], rested(frame, t, k, head, plan, profile)) };

      // The pad's share of the line in plan, where its height is the pad's.
      const pad: AutoMovieVector3Tuple = frame.at(t.pad[0], t.pad[1], head[1]);
      const dx: number = plan[0] - head[0];
      const dz: number = plan[2] - head[2];
      const share: number =
        ((pad[0] - head[0]) * dx + (pad[2] - head[2]) * dz) / (dx * dx + dz * dz);
      const y: number = head[1] + (t.pad[2] * frame.L - head[1]) / share;
      return { head, tip: frame.at(t.tip[0], t.tip[1], y) };
    },
  );
}

/**
 * The apex height that rests an observed distal pad on the floor: the span
 * law's plantar share at the pad and the pad's fullness there, over the
 * line's plan length (the apex's height changes it by a cosine).
 */
function rested(
  frame: IAutoMovieHumanFootFrame.IFrame,
  t: IAutoMovieHumanFootPrior.IToe,
  k: number,
  head: AutoMovieVector3Tuple,
  plan: AutoMovieVector3Tuple,
  profile: IAutoMovieHumanFootFrame.IToeProfile,
): number {
  const shaft: number = 0.5 * t.breadth * frame.B;
  const half: number = shaft * t.pulp;
  const length: number = Math.hypot(
    plan[0] - head[0],
    plan[1] - head[1],
    plan[2] - head[2],
  );
  // The line runs through the middles of the toe's sections.
  const plantar0: number =
    half *
    t.depth *
    humanFootToeTaperPrepareTaper(k, length, shaft, profile.knots)(PAD * length)[1];
  const joint: number = t.joints[t.joints.length - 1]! * length;
  const middle: number = (joint + length) / 2;
  const plantar: number =
    plantar0 +
    humanHandWindowMass(
      profile.pulp ?? HUMAN_HAND_WINDOW_PULP,
      { length: length - joint, width: half, depth: plantar0 },
      PAD * length - middle,
      0,
    );
  return head[1] + (plantar + PAD_CLEARANCE - head[1]) / PAD;
}

/**
 * Share of a toe's line at which an observed distal pad rests on the floor.
 * Convention.
 */
const PAD: number = 0.8;

/**
 * An observed pad's plantar skin over the floor, mm. Convention.
 */
const PAD_CLEARANCE: number = 0.5;
