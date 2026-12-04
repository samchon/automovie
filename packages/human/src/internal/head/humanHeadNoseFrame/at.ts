import type { IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadNoseFrame, IAutoMovieHumanHeadPrior } from "@automovie/interface";

export function at(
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
