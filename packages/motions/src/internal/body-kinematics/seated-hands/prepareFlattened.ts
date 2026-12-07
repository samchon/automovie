import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareSeatedFlatHand } from "../../seated-placement/prepareSeatedFlatHand";

/**
 * Actuate the fingers of each placed hand along with its wrist: the flat hand
 * with its thumb's metacarpal twisted until the thumb clears the palmar plane
 * (`prepareSeatedFlatHand`), so a palm laid on a thigh or an armrest does not
 * drive its thumb into it.
 */
export function prepareFlattened(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  const flats: ReturnType<typeof prepareSeatedFlatHand>[] = sides.map(
    (side: AutoMovieHumanSide): ReturnType<typeof prepareSeatedFlatHand> =>
      prepareSeatedFlatHand(body, side),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    let out: IAutoMovieMotionHumanPosture = posture;
    for (const flat of flats) out = flat(out, ratio);
    return out;
  };
}
