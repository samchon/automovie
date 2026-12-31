import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, distance } from "../vectors/vector3";
import type { IStrapEnd } from "./IStrapEnd";
import type { IWrapSurroundings } from "./IWrapSurroundings";

/**
 * Place the strap centre line and report the greatest remaining penetration.
 * The last push can undo clearance at an earlier support. Its length alone
 * gives no clearance guarantee for the returned point.
 */
export function restOnSupport(
  place: IAutoMovieVector3, around: IWrapSurroundings, radius: number, tolerance: number,
): IStrapEnd & { readonly depth: number } {
  let point: IAutoMovieVector3 = place;
  let out: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const nearLimit: number = radius + tolerance;
  for (let round: number = 0; round < ROUNDS; ++round) {
    let nearest: number = Infinity;
    let moved: number = 0;
    around.meet(
      () => point,
      () => point,
      nearLimit,
      (gap, normal) => {
        if (gap < nearest) {
          nearest = gap;
          out = normal;
        }
        if (gap >= radius) return;
        point = addScaled(point, normal, radius - gap);
        moved = Math.max(moved, radius - gap);
      },
    );
    if (round === 0 && nearest === Infinity) {
      if (around.ball !== null) {
        const farLimit: number =
          distance(point, around.ball.centre) + around.ball.radius + tolerance;
        around.meet(
          () => point,
          () => point,
          farLimit,
          (gap, normal) => {
            if (gap < nearest) {
              nearest = gap;
              out = normal;
            }
          },
        );
      }
      return { point, out, depth: 0 };
    }
    if (moved === 0) return { point, out, depth: 0 };
    if (moved <= tolerance) break;
  }
  // Read every gap at the same final point, including when the two sides
  // of a narrow slot have pushed the centre back and forth for all rounds.
  let depth = 0;
  around.meet(
    () => point,
    () => point,
    nearLimit,
    (gap) => {
      if (gap < radius) depth = Math.max(depth, radius - gap);
    },
  );
  return { point, out, depth };
}

/** Rounds in which a place between several parts is moved out of each in turn. */
const ROUNDS: number = 32;
