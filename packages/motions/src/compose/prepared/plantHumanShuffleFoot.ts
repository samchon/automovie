import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import type { IHumanShuffle } from "./IHumanShuffle";
import { windowHumanShuffle } from "./windowHumanShuffle";

/*
 * A foot's plants through its steps: between its swings, and through a pivot,
 * none before an airborne entry foot lands.
 */
export function plantHumanShuffleFoot(
  shuffle: IHumanShuffle,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPreparedContact[] {
  if (side === shuffle.free) return [];
  const windows: readonly (readonly [number, number])[] = Array.from(
    { length: side === shuffle.pivot ? 0 : shuffle.count },
    (_unused: unknown, k: number): readonly [number, number] | undefined =>
      windowHumanShuffle(shuffle, side, k),
  ).filter(
    (
      window: readonly [number, number] | undefined,
    ): window is readonly [number, number] => window !== undefined,
  );
  return [-1, ...windows.keys()]
    .map(
      (k: number): IAutoMovieMotionHumanPreparedContact => ({
        part: `${side}Foot`,
        kind: "plant",
        from: (windows[k]?.[1] ?? 0) / shuffle.duration,
        to: (windows[k + 1]?.[0] ?? shuffle.duration) / shuffle.duration,
        support: { kind: "ground" },
      }),
    )
    .filter(
      (contact: IAutoMovieMotionHumanPreparedContact, k: number): boolean =>
        contact.to > contact.from && !(k === 0 && side === shuffle.airborne),
    );
}
