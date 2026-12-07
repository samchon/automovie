import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadNoseFrame,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

/**
 * The nose's frame at a height.
 *
 * @param plan The landmark skeleton.
 * @param face The prior's face constants (the alar lobule's place).
 * @param y Height of the point.
 * @returns The measures every nasal piece reads.
 */
export function humanHeadNoseFrameAt(
  plan: Pick<
    IAutoMovieHumanHeadLayout,
    "nasion" | "tip" | "subnasale" | "noseWidth" | "noseLead"
  >,
  face: Pick<IAutoMovieHumanHeadPrior.IFace, "ala">,
  y: number,
): IAutoMovieHumanHeadNoseFrame.IFrame {
  const span: number = plan.nasion - plan.tip;
  return {
    span,
    width: plan.noseWidth,
    lead: plan.noseLead,
    v: (y - plan.tip) / span,
    lobeY: plan.subnasale + face.ala[2]! * span,
  };
}
