import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import type { IStroke } from "./IStroke";

/** The pad holds through release and then rises to the authored hover. */
export function thumbKeys(
  strokes: readonly IStroke[],
  side: AutoMovieHumanSide,
): readonly IAutoMovieMotionHumanHand.ISequenceKey<string>[] {
  return strokes
    .filter((stroke: IStroke): boolean => stroke.side === side)
    .flatMap((
      stroke: IStroke,
    ): IAutoMovieMotionHumanHand.ISequenceKey<string>[] => [
      {
        time: stroke.landed,
        stop: true,
        digits: [{ type: "contact", digit: "thumbPad", target: stroke.key }],
      },
      { time: stroke.released, stop: true, digits: [] },
      {
        time: stroke.lifted,
        stop: true,
        digits: [{ type: "contact", digit: "thumbPad", target: stroke.hover, hold: false }],
      },
    ]);
}
