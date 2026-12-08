import type {
  IAutoMovieHumanHeadNoseBase,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

/**
 * Height where the nose's base meets the face, at a distance from the
 * midline, and its slope across: the subnasale at the columella, a little
 * higher under the alar rims, and level past them. A base that fell away past
 * the wing bent its line at 0.3 mm and kept the lobule's tail below it, whose
 * cut edge the trim then had to round.
 *
 * @param plan The landmark skeleton.
 * @param face The prior's face constants (the base's rise).
 * @param a Distance of the point from the midline, `|z|`.
 * @returns `[height, slope across]`.
 */
export function humanHeadNoseBaseLine(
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
