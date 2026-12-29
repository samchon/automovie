import type { ITravelBody } from "./ITravelBody";
import { varyLink } from "./varyLink";

/**
 * Bound how far each link moves against its carrier between two seconds: metres of its
 * slides, radians of its turns, and metres from its origin to the point about which it
 * turns.
 *
 * Every number is a way and not a distance of ends, so a joint that goes and comes back
 * is not taken for one at rest. The axes of a joint act one after the other, so their ways
 * add. The place and the attitude of a root, or of a link that came off, have a second
 * bound from their greatest rates, and the lesser counts.
 *
 * Queries share bounds for whole stretches and evaluate partial ends separately.
 *
 * @param out Three numbers for each link, all of them written.
 */
export function varyLinks(
  bodies: readonly ITravelBody[],
  from: number,
  to: number,
  out: Float64Array,
): void {
  if ((from <= to) === false)
    throw new RangeError(`The movement from ${from} to ${to} s was asked, whose end lies before its begin.`);
  out.fill(0);
  if (from === to) return;
  for (const body of bodies) {
    if (body.closure !== undefined) {
      for (let i: number = 0; i < body.closure.length; ++i)
        varyLink(body, body.closure[i]!, from, to, out);
    } else {
      for (let number: number = 0; number < body.rig.links.length; ++number)
        varyLink(body, number, from, to, out);
    }
  }
}
