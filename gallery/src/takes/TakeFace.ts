import type { AutoMovieFacialControlChannel } from "@automovie/interface";

import type { ITake } from "./structures/ITake";

/** The stored form of a performer's face, and its weights as a face shows them. */
export namespace TakeFace {
  /** Stored units in a channel weight of 1. */
  export const SCALE: number = 1000;

  /**
   * Read the weights of one stored frame.
   *
   * @param frame One row of `ITake.IFace.frames`.
   * @returns Each shown channel's weight in [0, 1]. An absent channel rests.
   */
  export function weights(
    frame: ITake.IFaceFrame,
  ): ReadonlyMap<AutoMovieFacialControlChannel, number> {
    return new Map(
      (Object.entries(frame) as [AutoMovieFacialControlChannel, number][]).map(
        ([channel, stored]): [AutoMovieFacialControlChannel, number] => [channel, stored / SCALE],
      ),
    );
  }
}
