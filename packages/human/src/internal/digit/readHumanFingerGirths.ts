import type {
  AutoMovieBodySide,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanFingerGirths,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import { HUMAN_FINGER_GIRTHS } from "./HUMAN_FINGER_GIRTHS";

/** The girths that were taken of the fingers of both hands, without any other measure of the hands. */
export function readHumanFingerGirths(
  extremities: IAutoMovieHumanExtremityDimensions | undefined,
): IAutoMovieHumanPair<IAutoMovieHumanFingerGirths> {
  const read = (side: AutoMovieBodySide): IAutoMovieHumanFingerGirths => {
    const hand: IAutoMovieHumanFingerGirths = extremities?.hands?.[side] ?? {};
    return Object.fromEntries(Object.values(HUMAN_FINGER_GIRTHS).flatMap((
      field,
    ) =>
      (hand[field] === undefined ? [] : [[field, hand[field]]])));
  };
  return { left: read("left"), right: read("right") };
}
