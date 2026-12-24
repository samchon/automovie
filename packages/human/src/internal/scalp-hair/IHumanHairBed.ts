import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairField } from "./IHumanHairField";
import type { IHumanHairLocks } from "./IHumanHairLocks";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";

/** What a card is fitted to. */
export interface IHumanHairBed {
  /** Hair of the cut. */
  readonly strands: IHumanHairStrands;

  /** Locks it was hung in. */
  readonly locks: IHumanHairLocks;

  /** The hair that cards may cover, by place. */
  readonly field: IHumanHairField;

  /** Shade of every point, three factors each. */
  readonly colours: Float32Array;

  /** Middle of the head, figure metres. */
  readonly centre: AutoMovieVector3Tuple;

  /** Skin of the head, null where the hair needs no clearance. */
  readonly shell: IHumanHairShell | null;

  /**
   * Distances to the next locks on the left and on the right of a place.
   *
   * @param lock Lock of the card itself.
   * @param side Side of the parts that it grows on.
   * @param point Place on the card, figure metres.
   * @param frame Unit directions across the card, along it and out of it.
   */
  readonly pitch: (
    lock: number, side: number, point: AutoMovieVector3Tuple,
    frame: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple],
  ) => readonly [number, number];
}
