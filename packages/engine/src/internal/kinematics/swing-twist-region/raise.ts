import { SWING_TWIST_RAYS } from "../swing-twist/SWING_TWIST_RAYS";
import { SLOPE } from "./SLOPE";

/**
 * Raise the radius to the least `SLOPE`-limited function at or above it.
 *
 * Where the region's edge runs along a ray, the reach jumps between rays and
 * so would a projection; raising gains a sliver beside such an edge and loses
 * nothing. A ray `apart` away lends `table[other] - SLOPE * apart * width`,
 * which stops being positive past the greatest radius, so only nearer rays are
 * read and each value equals what all rays would give.
 */
export function raise(table: Float64Array): Float64Array {
  const raised: Float64Array = new Float64Array(
    SWING_TWIST_RAYS,
  );
  const width: number = 360 / SWING_TWIST_RAYS;
  let top: number = 0;
  for (let ray: number = 0; ray < SWING_TWIST_RAYS; ++ray) top = Math.max(top, table[ray]!);
  for (let ray: number = 0; ray < SWING_TWIST_RAYS; ++ray) {
    let most: number = 0;
    for (let apart: number = 0; 2 * apart <= SWING_TWIST_RAYS; ++apart) {
      const drop: number = SLOPE * apart * width;
      if (drop >= top) break;
      most = Math.max(
        most,
        table[(ray + apart) % SWING_TWIST_RAYS]! - drop,
        table[(ray + SWING_TWIST_RAYS - apart) % SWING_TWIST_RAYS]! - drop,
      );
    }
    raised[ray] = Math.min(180, most);
  }
  return raised;
}
