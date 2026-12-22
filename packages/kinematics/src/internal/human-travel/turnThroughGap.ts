import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/** The share of a gap that walkers fill at most before they turn their shoulders: 1 / 1.3. */
const COMFORT: number = 1 / 1.3;

/** How a body goes through a gap. */
interface IGapTurn {
  /** The least degrees that the trunk turns from the way, 0 to 90. */
  turn: number;

  /** Half the breadth of the turned body across the way, and along it. Metres. */
  across: number;
  along: number;
}

/**
 * Find the least turn of the trunk that brings a body through a gap.
 *
 * At the height of the chest the body is an ellipse between two circles, the
 * upper arms. Its breadth across the way falls with the turn, and each part
 * has its turn in closed form. The body turns until it fills no more of the gap
 * than walkers do unasked. Where even a body side on fills more, it goes side on.
 *
 * @reference Warren and Whang 1987, Visual guidance of walking through
 *   apertures, Journal of Experimental Psychology: Human Perception and
 *   Performance 13(3):371-383. Walkers turn their shoulders where the gap is
 *   narrower than 1.3 shoulder breadths.
 * @param width Metres between both surfaces.
 */
export function turnThroughGap(
  width: number, body: Pick<IAutoMovieBodyMeasure, "shoulderHalfWidth" | "upperArmRadius" | "chestBreadth" | "chestDepth">,
): IGapTurn {
  const { shoulderHalfWidth: shoulder, upperArmRadius: arm } = body;
  const wide: number = body.chestBreadth / 2, deep: number = body.chestDepth / 2;
  function halfAt(turn: number): number {
    const cosine: number = Math.cos(turn), sine: number = Math.sin(turn);
    return Math.max(shoulder * cosine + arm, Math.hypot(wide * cosine, deep * sine));
  }
  function least(half: number): number {
    if (half < arm || half < deep) return Math.PI / 2;
    const arms: number = Math.acos(Math.min(1, (half - arm) / shoulder));
    const chest: number = half >= wide ? 0 : Math.acos(Math.sqrt((half ** 2 - deep ** 2) / (wide ** 2 - deep ** 2)));
    return Math.max(arms, chest);
  }
  const turn: number = least(width * COMFORT / 2);
  return { turn: turn / Q.DEG2RAD, across: halfAt(turn), along: halfAt(Math.PI / 2 - turn) };
}
