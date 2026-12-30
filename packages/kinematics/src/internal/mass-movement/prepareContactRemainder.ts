import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { IBoundChain } from "../staged-motion/IBoundChain";
import { boundLinks } from "../staged-motion/boundLinks";
import type { IRelationSide } from "./IRelationSide";
import { takeRelationSide } from "./takeRelationSide";

/**
 * Bound the Hermite remainder of a frame rigid in a link over one knot span.
 *
 * Link rates bound the first four derivatives of the rotation product.
 * They also majorize the quaternion product: each joint uses half the
 * rotation vector and each normalized root occurs twice in its rotation.
 * A fixed frame offset adds its length times the fourth rotation rate.
 * A frame defined by another rule must retain its source evaluation.
 *
 * @returns No reader for a rule without a link bound. A reader can return
 *   null when the normalized root needs a shorter interval.
 */
export function prepareContactRemainder(
  staging: IAutoMovieResolvedStaging,
  placement: (body: number, second: number) => IAutoMovieResolvedPieces | undefined,
  target: IRelationSide,
  stretch: IAutoMovieMotionInterval,
): ((start: number, end: number) => IContactRates | null) | undefined {
  if (target.slides || target.link < 0 || target.body < 0) return undefined;
  const chain: IBoundChain[] = [];
  const seen = new Set<number>();
  let body = target.body;
  let link = target.link;
  while (body >= 0) {
    if (link < 0 || seen.has(body)) return undefined;
    seen.add(body);
    const own = placement(body, stretch.start);
    if (!own?.place || !own.attitude || own.interval.end < stretch.end) return undefined;
    const rig = staging.bodies[body]!.rig;
    const links: number[] = [];
    let detached = false;
    for (let at = link; at >= 0; at = rig.links[at]!.parent) {
      links.push(at);
      if (own.parted?.some((one) => one.link === at)) {
        detached = true;
        break;
      }
    }
    let carrier = -1;
    let parent = -1;
    if (!detached && own.holder >= 0)
      for (const frame of staging.statements[own.holder]!.frames.slice(0, 2)) {
        const held = takeRelationSide(staging, frame);
        if (!held.success) return undefined;
        if (held.value.slides || held.value.body === body) continue;
        carrier = held.value.body;
        parent = held.value.link;
        break;
      }
    chain.push({
      rig,
      links: links.reverse(),
      curves: { ...own, place: own.place, attitude: own.attitude, carrier, link: parent },
    });
    body = carrier;
    link = parent;
  }
  chain.reverse();
  const arm = V.length(target.at.position);
  const read = (interval: IAutoMovieMotionInterval): IContactRates | null => {
    const rates = boundLinks(chain, interval, true)?.[target.link];
    if (!rates) return null;
    const widen = 1 + BOUND_ROUNDING;
    return {
      speed: widen * rates.turn[1]!,
      place: widen * (rates.place[4]! + arm * rates.turn[4]!),
      turn: widen * rates.turn[4]!,
    };
  };
  // All children can reuse a bound over the enclosing span. Only a
  // denominator that could vanish requires another pass down the chain.
  const whole = read(stretch);
  if (whole) return constantRates(whole);
  return (start, end) => start === stretch.start && end === stretch.end
    ? null
    : read({ start, end });
}

/** Release the chain and its curves once a single bound covers every subdivision. */
function constantRates(rates: IContactRates): () => IContactRates {
  return () => rates;
}

interface IContactRates {
  readonly speed: number;
  readonly place: number;
  readonly turn: number;
}
