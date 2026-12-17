import type {
  IAutoMovieHumanTrunkNeckSeat,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { HUMAN_TRUNK_NECK_SEAT_STEP } from "./HUMAN_TRUNK_NECK_SEAT_STEP";
import { humanTrunkNeckSeatRingAt } from "./humanTrunkNeckSeatRingAt";

/**
 * The lateral outline's value and its first two derivatives at a height, by
 * one-sided differences over three heights `STEP` apart (second order), since
 * the ring is the chain's first and the outline is read upward.
 *
 * @param neck The neck chain.
 * @param y Height of the ring's bottom, mm.
 * @returns The outline's jet.
 */
export function humanTrunkNeckSeatLateral(
  neck: IAutoMovieLoftChain,
  y: number,
): IAutoMovieHumanTrunkNeckSeat.ILateral {
  function extreme(h: number): number {
    return Math.max(
      ...humanTrunkNeckSeatRingAt(neck, h).map((
        p: [number, number, number],
      ): number => p[2]),
    );
  }
  const z0: number = extreme(y);
  const z1: number = extreme(y + HUMAN_TRUNK_NECK_SEAT_STEP);
  const z2: number = extreme(y + 2 * HUMAN_TRUNK_NECK_SEAT_STEP);

  return {
    y,
    z: z0,
    slope: (-3 * z0 + 4 * z1 - z2) / (2 * HUMAN_TRUNK_NECK_SEAT_STEP),
    curvature: (z0 - 2 * z1 + z2) / (HUMAN_TRUNK_NECK_SEAT_STEP * HUMAN_TRUNK_NECK_SEAT_STEP),
  };
}
