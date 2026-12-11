import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanGingiva } from "./humanGingiva";
import { humanTongue } from "./humanTongue";
import { humanToothCrown } from "./humanToothCrown";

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
): IAutoMovieViewPart[] {
  const jaw = (which: "upper" | "lower"): IAutoMovieHumanToothPlacement[] =>
    mouth.teeth.filter(
      (t: IAutoMovieHumanToothPlacement): boolean => t.jaw === which,
    );
  return [
    ...mouth.teeth.map(
      (t: IAutoMovieHumanToothPlacement): IAutoMovieViewPart => humanToothCrown(t, step),
    ),
    humanGingiva(jaw("upper"), step),
    humanGingiva(jaw("lower"), step),
    humanTongue(mouth.tongue, step),
  ];
}
