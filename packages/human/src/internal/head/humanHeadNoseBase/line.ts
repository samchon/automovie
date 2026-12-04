import type { IAutoMovieHumanHeadNoseBase, IAutoMovieHumanHeadPrior } from "@automovie/interface";

export function line(
  plan: Pick<
    IAutoMovieHumanHeadNoseBase.IInput,
    "subnasale" | "nasion" | "tip" | "noseWidth"
  >,
  face: Pick<IAutoMovieHumanHeadPrior.IFace, "underside">,
  a: number,
): IAutoMovieHumanHeadNoseBase.LineResult {
  const u: number = Math.min(1, a / plan.noseWidth);
  const rise: number = (plan.nasion - plan.tip) * face.underside[0]!;
  return [
    plan.subnasale + rise * u * u * (3 - 2 * u),
    (rise * 6 * u * (1 - u)) / plan.noseWidth,
  ];
}
