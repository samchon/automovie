import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartPressSites,
} from "@automovie/interface";

/** Press one or several digits of a hand down together, the arm kept. */
export function declareHumanPress<Instant extends string>(
  { side, start, time, holdEnd, end }: Omit<
    IAutoMovieMotionHumanHand.IChord<Instant>,
    "phases" | "keys"
  >,
  keys: readonly Pick<
    IAutoMovieMotionHumanPartPressSites.IContact<Instant>,
    "digit" | "target" | "travel" | "drive"
  >[],
): IAutoMovieMotionHumanPartPressSites<Instant> {
  return {
    type: "pressSites",
    props: {
      side,
      arms: "kept",
      start,
      contacts: keys.map((
        key: typeof keys[number],
      ): IAutoMovieMotionHumanPartPressSites.IContact<Instant> => ({
        ...key,
        touch: start,
        time,
        ...(holdEnd === undefined ? {} : { hold: holdEnd }),
        ...(end === undefined ? {} : { rest: end }),
      })),
    },
  };
}
