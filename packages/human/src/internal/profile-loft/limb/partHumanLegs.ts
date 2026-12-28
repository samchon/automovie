import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { clearHumanThigh } from "./clearHumanThigh";

/**
 * Lay the plane at which each leg ends beside the other.
 *
 * The legs are drawn apart and close by a turn about the hip, which brings skin in by its way below the hip. A plane that
 * stood upright would only close at its lowest place and leave a hollow over it. So it leans outwards from the middle of the
 * body at the hip, and one turn closes it everywhere. It leans no more than the leg itself, which closes no farther than until
 * the ankle stands under the hip.
 *
 * @param girth Tape round one thigh, in millimetres.
 * @param tape Height of that tape, where the plane lies `clearHumanThigh` from the middle, or as far as this turn closes.
 * @param hip Joint of the left leg, as the ankle.
 * @returns Way from the middle of the body to the plane at a height. It gets negative over the hip.
 */
export function partHumanLegs(
  girth: number, tape: number, hip: AutoMovieVector3Tuple, ankle: AutoMovieVector3Tuple,
): (height: number) => number {
  const hipHeight = hip[1];
  const drop = hipHeight - tape;
  const most: number = Math.max(0, (ankle[0] - hip[0]) / (hipHeight - ankle[1]));
  const clear: number = clearHumanThigh(girth, most * drop);
  const lean: number = Math.min(clear / drop, most);
  return (height) => clear + lean * (tape - height);
}
