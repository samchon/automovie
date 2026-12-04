import type { IAutoMovieHumanTrunkNeckSeat, IAutoMovieLoftChain } from "@automovie/interface";

import { lateral } from "./lateral";
import { COUNT } from "./COUNT";
import { ringAt } from "./ringAt";

export function read(
  neck: IAutoMovieLoftChain,
): IAutoMovieHumanTrunkNeckSeat.ISeat {
  const y: number = neck.layers[0]!.y;
  const ring: [number, number, number][] = ringAt(neck, y);

  // This internal ring's side support is its most lateral point on +z.
  let side: [number, number, number] = ring[0]!;
  for (const p of ring) if (p[2] > side[2]) side = p;

  return {
    y,
    width: side[2],
    middle: side[0],
    front: ring[0]!,
    back: ring[COUNT / 2]!,
    side,
    lateral: lateral(neck, y),
  };
}
