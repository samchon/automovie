import type { ITravelBody } from "./ITravelBody";
import { bendLink } from "./bendLink";

/**
 * Bound how fast each link moves against its carrier between two seconds: speed and
 * acceleration of its slides in metres, and `o` and `o'` of its turns in radians.
 *
 * The second derivative of the link's rotation is at most `o' + o²`. For a swing `o'` alone
 * is no bound of the turning acceleration. Axes that act one after the other add.
 *
 * Uses precomputed per-stretch bounds on `ICurveTrack` and shares range maxima across queries.
 *
 * @param out Four numbers for each link, all of them written.
 */
export function bendLinks(
  bodies: readonly ITravelBody[],
  from: number,
  to: number,
  out: Float64Array,
): void {
  if ((from <= to) === false)
    throw new RangeError(`The speeds from ${from} to ${to} s were asked, whose end lies before its begin.`);
  out.fill(0);
  for (const body of bodies) {
    if (body.closure !== undefined) {
      for (let i: number = 0; i < body.closure.length; ++i)
        bendLink(body, body.closure[i]!, from, to, out);
    } else {
      for (let number: number = 0; number < body.rig.links.length; ++number)
        bendLink(body, number, from, to, out);
    }
  }
}
