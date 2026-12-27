import { LOFT_ROOM } from "../loft-solid/LOFT_ROOM";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";

/**
 * Height over the skins of two or three parts at which their joined skin passes the place as far from each.
 *
 * It is zero where the skins cross openly. Skins that face each other keep the gap between
 * them only as far as a ball rolls into it, as `measureLoftGap` fills it, so the place lies higher
 * the narrower the gap is.
 *
 * @param joined Whether two of the parts are joined, by their numbers. A part that is taken from another fills no gap.
 */
export function liftLoftCrossing(stands: readonly ILoftStand[], places: readonly ILoftPlace[], joined: (one: number, other: number) => boolean): number {
  let lift: number = 0;
  for (let i: number = 1; i < places.length; ++i)
    for (let j: number = 0; j < i; ++j) {
      const [[a, b, c], [x, y, z]] = [places[i]!.normal, places[j]!.normal];
      const cosine: number = Math.max(-1, a * x + b * y + c * z);
      if (cosine >= 0 || !joined(i, j)) continue;
      const ball: number = cosine * cosine * LOFT_ROOM * Math.min(stands[i]!.part.solid.detail, stands[j]!.part.solid.detail);
      // As far below the middle of the ball as from it to the skins, by the sine of half of the gap.
      const half: number = Math.sqrt((1 + cosine) / 2);
      const share: number = holdOf(stands[i]!, places[i]!) * holdOf(stands[j]!, places[j]!) * (1 - half);
      lift = Math.max(lift, ball * share / (half + share || 1));
    }
  return lift;
}

/** Share that the skin of a part keeps in a join at a place. */
const holdOf = ({ part: { holds } }: ILoftStand, { shares, vertices }: ILoftPlace): number =>
  (holds ? shares.reduce((sum, share, i) => sum + share * holds[vertices[i]!]!, 0) : 1);
