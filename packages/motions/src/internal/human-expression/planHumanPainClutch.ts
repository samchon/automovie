import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { PAIN_PROGRAMS } from "./PAIN_PROGRAMS";
import { RELEASE_CUTS } from "./RELEASE_CUTS";
import type { PainInstant } from "./pain-clutch/PainInstant";
import { preparePainContact } from "./preparePainContact";

/**
 * Guard a sore area and clutch it with one free hand.
 *
 * The palm goes to the temple, sternum or side of the neck. A reach behind
 * the body lays the back of the hand on the lower back with its fingers
 * pointing across the waist. The temple and neck use the selected hand's
 * side. The hand makes contact at `grip` after 0.625 s, follows the site's
 * bone, and returns to its entry posture within 0.5 s after `release`.
 * A cut to `stand` or `gesture` opens at `release`.
 *
 * Keefe et al. (1984) observed guarding and touching in low-back pain.
 * The guards, timing and other sites are provisional staging choices.
 *
 * @param context The occurrence with its site, hand and optional dwell.
 * @returns The guard and self-grip with `grip` as its decisive event, or the
 *   findings from admitting the hand, hold time or reachable contact.
 * @see https://pubmed.ncbi.nlm.nih.gov/6238269/
 * @see https://pubmed.ncbi.nlm.nih.gov/40359619/
 */
export function planHumanPainClutch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpression.IPainClutch>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { site, hand = "right", hold }: AutoMovieMotionHumanExpression.IPainClutch = context.params;
  const admitted: ReturnType<typeof admitHumanEntryFreeHand> =
    admitHumanEntryFreeHand(context, { side: hand, axis: "hand" });
  if (!admitted.success) return admitted;
  const side: AutoMovieHumanSide = admitted.value;
  return withContactWarnings(
    PAIN_PROGRAMS[site](context, {
      lengths: hold === undefined ? undefined : { clutch: hold },
      get operands(): readonly IAutoMovieMotionHumanOperand<PainInstant>[] {
        return [preparePainContact(site, side)];
      },
      interrupts: RELEASE_CUTS,
    }),
    admitted,
  );
}
