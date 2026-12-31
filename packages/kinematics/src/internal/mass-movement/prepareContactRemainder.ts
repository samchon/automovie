import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { IBoundChain } from "../staged-motion/IBoundChain";
import { boundLinks } from "../staged-motion/boundLinks";
import type { IRelationSide } from "./IRelationSide";
import { listBoundChain } from "./listBoundChain";

/**
 * Bound the rates of a frame rigid in a link over one knot span.
 *
 * Link rates bound the first four derivatives of the rotation product.
 * They also majorize the quaternion product: each joint uses half the
 * rotation vector and each normalized root occurs twice in its rotation.
 * A fixed frame offset adds its length times each rotation rate.
 * The fourth rates bound the remainder of a Hermite fit. All of them
 * together bound how fast a contact can slip between two readings.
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
): ((start: number, end: number) => IFrameRates | null) | undefined {
  if (target.slides || target.link < 0 || target.body < 0) return undefined;
  const chain: readonly IBoundChain[] | null = listBoundChain(staging, placement, target, stretch);
  if (chain === null) return undefined;
  const arm = AutoMovieGeometryVector3.length(target.at.position);
  const read = (interval: IAutoMovieMotionInterval): IFrameRates | null => {
    const rates = boundLinks(chain, interval, true)?.[target.link];
    if (!rates) return null;
    const widen = 1 + BOUND_ROUNDING;
    return {
      place: rates.place.map((value, order) =>
        widen * (value + arm * rates.turn[order]!)),
      turn: rates.turn.map((value) => widen * value),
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
function constantRates(rates: IFrameRates): () => IFrameRates {
  return () => rates;
}
