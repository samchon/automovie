import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3";
import type { IStrapEnd } from "./IStrapEnd";
import type { IWrapSurroundings } from "./IWrapSurroundings";

/** Where the centre line of a strap passes a place: there, or as near to it as the strap has room. */
export function restOnSupport(
  place: IAutoMovieVector3, around: IWrapSurroundings, radius: number, tolerance: number,
): IStrapEnd {
  let point: IAutoMovieVector3 = place;
  let out: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  for (let round: number = 0; round < ROUNDS; ++round) {
    let nearest: number = Infinity;
    let moved: number = 0;
    around.meet(
      () => point,
      () => point,
      Infinity,
      (distance, normal) => {
        if (distance < nearest) {
          nearest = distance;
          out = normal;
        }
        if (distance >= radius) return;
        point = addScaled(point, normal, radius - distance);
        moved = Math.max(moved, radius - distance);
      },
    );
    if (moved <= tolerance) break;
  }
  return { point, out };
}

/** Rounds in which a place between several parts is moved out of each in turn. */
const ROUNDS: number = 32;
