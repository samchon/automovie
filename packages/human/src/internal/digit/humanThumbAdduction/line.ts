import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import type { AutoMovieHumanThumbAdduction } from "../../../generation/AutoMovieHumanThumbAdduction";

import { STEP } from "./STEP";

type ICandidate = AutoMovieHumanThumbAdduction.ICandidate;

export function line(
  own: AutoMovieVector3Tuple,
  index: AutoMovieVector3Tuple,
  clear: (along: AutoMovieVector3Tuple) => boolean,
): ICandidate {
  const steps: number = Math.round(1 / STEP);
  for (let k: number = steps; k > 0; k--) {
    const share: number = k / steps;
    const along: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.add(
        AutoMovieHumanSegmentFrame.scale(own, 1 - share),
        AutoMovieHumanSegmentFrame.scale(index, share),
      ),
    );
    if (clear(along)) return { share, along };
  }
  return { share: 0, along: own };
}
