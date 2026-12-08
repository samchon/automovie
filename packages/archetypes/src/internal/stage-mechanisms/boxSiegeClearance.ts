import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { criticalSiegeClearance } from "./criticalSiegeClearance";
import { minimumSiegeClearance } from "./minimumSiegeClearance";
import { neighboursSiegeClearance } from "./neighboursSiegeClearance";

/**
 * Lowest unrotated box surface after its carrier's complete X rotation.
 */
export function boxSiegeClearance(
  at: IAutoMovieVector3,
  size: IAutoMovieVector3,
  height: number,
  first: number,
  last: number,
): number {
  let low: number = Infinity;
  const candidates: Set<number> = new Set([first, last]);
  for (const y of [-1, 1] as const)
    for (const z of [-1, 1] as const) {
      const cosine: number = at.y + (y * size.y) / 2 - height;
      const sine: number = at.z + (z * size.z) / 2;
      low = Math.min(low, minimumSiegeClearance(height, cosine, sine, first, last));
      criticalSiegeClearance(candidates, cosine, sine, first, last);
    }
  for (const angle of neighboursSiegeClearance(candidates, first, last)) {
    const current: ReturnType<typeof AutoMovieArchetypeFrame.upright> =
      AutoMovieArchetypeFrame.move(
        AutoMovieArchetypeFrame.turn(
          { x: 0, y: height, z: 0 },
          { x: -1, y: 0, z: 0 },
          angle,
        ),
        AutoMovieArchetypeFrame.upright(at),
      );
    for (const x of [-1, 1] as const)
      for (const y of [-1, 1] as const)
        for (const z of [-1, 1] as const)
          low = Math.min(
            low,
            AutoMovieEngineVector3.add(
              current.translation,
              AutoMovieEngineQuaternion.rotateVector(current.rotation, {
                x: (x * size.x) / 2,
                y: (y * size.y) / 2,
                z: (z * size.z) / 2,
              }),
            ).y,
          );
  }
  return low;
}
