import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import type { IHumanShuffle } from "./IHumanShuffle";
import { prepareWindowHumanShuffle } from "./windowHumanShuffle";

/*
 * A foot's plants through its steps: between its swings, and through a pivot,
 * none before an airborne entry foot lands.
 */
export function plantHumanShuffleFoot(
  shuffle: IHumanShuffle,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPreparedContact[] {
  if (side === shuffle.free) return [];
  const windowOf: (index: number) => IHumanShuffle.ISpan | undefined =
    prepareWindowHumanShuffle(shuffle, side);
  const swings: readonly IHumanShuffle.ISpan[] = Array.from(
    { length: side === shuffle.pivot ? 0 : shuffle.count },
    (_unused: unknown, k: number): IHumanShuffle.ISpan | undefined =>
      windowOf(k),
  ).filter(
    (window: IHumanShuffle.ISpan | undefined): window is IHumanShuffle.ISpan =>
      window !== undefined,
  );
  // Each plant starts where a swing ends and ends where the next one starts.
  const starts: readonly IHumanShuffle.ISpan[] = [
    ...swings,
    { start: shuffle.duration, end: shuffle.duration },
  ];
  return starts
    .map(
      (
        { start }: IHumanShuffle.ISpan,
        k: number,
      ): IAutoMovieMotionHumanPreparedContact => ({
        part: side === "left" ? "leftFoot" : "rightFoot",
        kind: "plant",
        start: (k === 0 ? 0 : starts[k - 1]!.end) / shuffle.duration,
        end: start / shuffle.duration,
        support: { kind: "ground" },
      }),
    )
    .filter(
      (contact: IAutoMovieMotionHumanPreparedContact, k: number): boolean =>
        contact.end > contact.start && !(k === 0 && side === shuffle.airborne),
    );
}
