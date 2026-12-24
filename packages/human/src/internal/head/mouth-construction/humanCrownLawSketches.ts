import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import type { IHumanMouthCrownLaw } from "../mouth-prior/IHumanMouthCrownLaw";
import { readHumanCrownSketch } from "./readHumanCrownSketch";

/**
 * A tooth kind's crown sketches read on their closed cubics, from the neck to
 * the edge.
 *
 * @returns Per sketch its height share and its readings: shares of half the
 *   width there and of the depth.
 */
export function humanCrownLawSketches(
  kind: keyof typeof HUMAN_MOUTH_PRIOR_CROWN,
): readonly { readonly at: number; readonly readings: readonly AutoMovieVector2Tuple[] }[] {
  return SKETCHES[kind];
}

function read(
  law: IHumanMouthCrownLaw,
): ReturnType<typeof humanCrownLawSketches> {
  return law.sketches.map(
    ({ at, outline: [labial, before, side, behind, lingual] }) => {
      const mesial = (
        [x, y]: IHumanMouthCrownLaw.IPoint,
      ): AutoMovieVector2Tuple => [
        -x,
        y,
      ];
      return {
        at,
        readings: readHumanCrownSketch([
          [...side],
          [...before],
          [...labial],
          mesial(before),
          mesial(side),
          mesial(behind),
          [...lingual],
          [...behind],
        ]),
      };
    },
  );
}

const SKETCHES: Readonly<Record<keyof typeof HUMAN_MOUTH_PRIOR_CROWN, ReturnType<typeof humanCrownLawSketches>>> = {
  incisor: read(HUMAN_MOUTH_PRIOR_CROWN.incisor),
  canine: read(HUMAN_MOUTH_PRIOR_CROWN.canine),
  premolar: read(HUMAN_MOUTH_PRIOR_CROWN.premolar),
  molar: read(HUMAN_MOUTH_PRIOR_CROWN.molar),
};
