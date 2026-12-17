import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanGingiva } from "./humanGingiva";
import { humanTongue } from "./humanTongue";
import { humanToothCrown } from "./humanToothCrown";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * The mouth's separate parts behind the lining: every tooth's crown, each
 * jaw's gum and the tongue, as closed lofts.
 *
 * @param mouth The mouth.
 * @param step Largest station step of each loft, mm.
 * @returns The parts, crowns first.
 */
export function humanMouthParts(
  mouth: IAutoMovieHumanOralAnatomy,
  step: number,
  group?: "upper" | "lower" | "tongue",
): IAutoMovieViewPart[] {
  if (!(step > 0 && Number.isFinite(step)))
    throw new RangeError("mouth loft step must be finite and positive");
  if (group === "tongue") return [humanTongue(mouth.tongue, step)];
  const teeth: Map<IAutoMovieHumanToothPlacement, IAutoMovieViewPart> = new Map();
  const gums: IAutoMovieViewPart[] = [];
  for (const jaw of ["upper", "lower"]) {
    if (group !== undefined && jaw !== group) continue;
    const row: IAutoMovieHumanToothPlacement[] = mouth.teeth.filter(
      (tooth: IAutoMovieHumanToothPlacement): boolean => tooth.jaw === jaw,
    );
    const arch: IAutoMovieHumanToothPlacement[] = [
      ...row.filter((tooth: IAutoMovieHumanToothPlacement): boolean => tooth.neck[2] < 0).reverse(),
      ...row.filter((tooth: IAutoMovieHumanToothPlacement): boolean => tooth.neck[2] > 0),
    ];
    for (const tooth of arch)
      teeth.set(tooth, humanToothCrown(tooth, humanToothCrownSections(tooth), step));
    gums.push(humanGingiva(arch, step));
  }
  return [
    ...mouth.teeth
      .filter((tooth: IAutoMovieHumanToothPlacement): boolean =>
        group === undefined || tooth.jaw === group,
      )
      .map((tooth: IAutoMovieHumanToothPlacement): IAutoMovieViewPart => teeth.get(tooth)!),
    ...gums,
    ...(group === undefined ? [humanTongue(mouth.tongue, step)] : []),
  ];
}
