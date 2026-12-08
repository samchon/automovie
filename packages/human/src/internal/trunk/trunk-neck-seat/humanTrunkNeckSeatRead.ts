import type {
  IAutoMovieHumanTrunkNeckSeat,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { HUMAN_TRUNK_NECK_SEAT_COUNT } from "./HUMAN_TRUNK_NECK_SEAT_COUNT";
import { humanTrunkNeckSeatLateral } from "./humanTrunkNeckSeatLateral";
import { humanTrunkNeckSeatRingAt } from "./humanTrunkNeckSeatRingAt";

/**
 * Read the neck's bottom ring.
 *
 * @param neck The neck chain, named `head`.
 * @returns Its landmarks and lateral outline.
 */
export function humanTrunkNeckSeatRead(
  neck: IAutoMovieLoftChain,
): IAutoMovieHumanTrunkNeckSeat.ISeat {
  const y: number = neck.layers[0]!.y;
  const ring: [number, number, number][] = humanTrunkNeckSeatRingAt(neck, y);

  // This internal ring's side support is its most lateral point on +z.
  let side: [number, number, number] = ring[0]!;
  for (const p of ring) if (p[2] > side[2]) side = p;

  return {
    y,
    width: side[2],
    middle: side[0],
    front: ring[0]!,
    back: ring[HUMAN_TRUNK_NECK_SEAT_COUNT / 2]!,
    side,
    lateral: humanTrunkNeckSeatLateral(neck, y),
  };
}
