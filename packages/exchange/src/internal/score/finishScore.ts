import type { IAutoMovieScore } from "@automovie/interface";

import type { IScoreBar } from "./IScoreBar";

/**
 * Order a score's notes, give each its seconds and time the bars as played.
 *
 * @param seconds Score seconds at a tick, or null before the first tempo.
 * @param order The bars in the order in which they are played.
 */
export function finishScore(
  props: Omit<IAutoMovieScore, "notes" | "bars" | "played"> & {
    readonly notes: readonly Omit<IAutoMovieScore.INote, "seconds">[];
    readonly bars: readonly IScoreBar[];
  },
  seconds: (tick: number) => number | null,
  order: readonly { readonly bar: number; readonly pass: number }[],
): IAutoMovieScore {
  let second: number | null = 0;
  return {
    ...props,
    bars: props.bars.map(
      ({ tick, length, name }: IScoreBar): IAutoMovieScore.IBar => ({
        tick,
        length,
        name,
      }),
    ),
    played: order.map(({ bar, pass }): IAutoMovieScore.IPlayedBar => {
      const { tick, length }: IScoreBar = props.bars[bar]!;
      const from: number | null = seconds(tick);
      const end: number | null = seconds(tick + length);
      const start: number | null = from === null ? null : second;
      second =
        start === null || from === null || end === null
          ? null
          : start + (end - from);
      return { bar, pass, second: start };
    }),
    notes: [...props.notes]
      .sort(
        (a, b): number =>
          a.onset - b.onset ||
          a.track - b.track ||
          (a.channel ?? 0) - (b.channel ?? 0) ||
          // Grace notes stand before the notes of their tick, and in their written order.
          Number(a.grace === null) - Number(b.grace === null) ||
          (a.grace === null ? (a.pitch ?? -1) - (b.pitch ?? -1) : 0),
      )
      .map((note): IAutoMovieScore.INote => {
        const start: number | null = seconds(note.onset);
        return {
          ...note,
          seconds:
            start === null
              ? null
              : { start, end: seconds(note.onset + note.duration)! },
        };
      }),
  };
}
