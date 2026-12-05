import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/**
 * Prepare the height of the floor a fall lands on.
 *
 * It is the surface under the entry's planted feet: the lower planted ankle
 * less the body's ankle height, so a fall on a raised deck rests on the deck.
 * With no planted foot it reads both ankles.
 *
 * @param body The body.
 * @returns The reader of the floor's world height, metres, of an entered
 *   state.
 */
export function prepareReactionFloor(
  body: IAutoMovieMotionHumanBody,
): (entry: IAutoMovieMotionHumanEntryState) => number {
  const ankleHeight: number = body.measure.ankleHeight;
  return (entry: IAutoMovieMotionHumanEntryState): number => {
    const { left, right }: IAutoMovieMotionHumanEntryState["feet"] = entry.feet;
    const leftPlanted: boolean = left.planted;
    const rightPlanted: boolean = right.planted;
    const ankle: number =
      leftPlanted === rightPlanted
        ? Math.min(left.ankle.y, right.ankle.y)
        : (leftPlanted ? left : right).ankle.y;
    return ankle - ankleHeight;
  };
}
