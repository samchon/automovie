import { AutoMovieCoreVelocityDt } from "@automovie/core";

import type { ISupportRefinement } from "./ISupportRefinement";

/**
 * Add fitted keys where the body leaves its supports between two keys.
 *
 * Two postures that keep every contact do not keep them in between once their
 * joints are interpolated. MoveIt 2 bisects such an interval: it compares the
 * interpolated midpoint with the one wanted, and where they differ solves the
 * midpoint and does the same to each half (`cartesian_interpolator.cpp`,
 * `validateAndImproveInterval` lines 63–109, BSD-3-Clause). Klampt projects
 * the interpolated midpoint back onto the contacts the same way
 * (`ConstrainedInterpolator.cpp`, BSD-3-Clause). Here the span is read at its
 * displayed frames, and the midpoint starts from the posture displayed there,
 * so a span that holds keeps its motion.
 *
 * A span no longer than two frames is not divided, unless the caller names a
 * displayed frame inside it to divide at. One whose midpoint has no fitted
 * posture stays as it was, for the certificate to judge.
 */
export function refineSupportKeys<
  Key extends { time: number; type: "stop" | "pass"; posture: object },
  Read,
  Fault extends {},
>(props: ISupportRefinement<Key, Read, Fault>): readonly Key[] {
  const { play, fault, between, alike }: typeof props = props;
  const split: (from: Key, to: Key) => number | undefined = props.split ??
    ((from: Key, to: Key): number | undefined =>
      to.time - from.time <= 2 * AutoMovieCoreVelocityDt
        ? undefined
        : (from.time + to.time) / 2);
  const decided: IDecision<Key>[] = [];
  let keys: readonly Key[] = props.keys;
  for (;;) {
    const read: Read | undefined = play(keys);
    if (read === undefined) return keys;
    const next: Key[] = keys.slice(0, 1);
    for (let i: number = 1; i < keys.length; ++i) {
      const span: ISpan<Key> = spanOf(keys, i);
      const decision: IDecision<Key> = decided.find(
        (other: IDecision<Key>): boolean => same(other.span, span),
      ) ?? decide(read, span);
      if (decision.middle !== undefined)
        next.push({
          ...decision.middle,
          // The span decided here keeps its second exactly; a repeat places
          // it as far into its own span.
          time: decision.span === span
            ? decision.time
            : span.from.time + (span.to.time - span.from.time) * decision.share,
        });
      next.push(span.to);
    }
    if (next.length === keys.length) return keys;
    keys = next;
  }

  function decide(read: Read, span: ISpan<Key>): IDecision<Key> {
    const { from, to }: ISpan<Key> = span;
    const time: number | undefined = split(from, to);
    const broken: Fault | undefined =
      time === undefined ? undefined : fault(read, from, to);
    const at: number = time ?? (from.time + to.time) / 2;
    const decision: IDecision<Key> = {
      span,
      time: at,
      share: (at - from.time) / (to.time - from.time),
      middle:
        broken === undefined || time === undefined
          ? undefined
          : between(read, from, to, time, broken),
    };
    decided.push(decision);
    return decision;
  }

  /** A repeated movement repeats its spans, whose shape their length keeps. */
  function same(a: ISpan<Key>, b: ISpan<Key>): boolean {
    return (
      a.from.posture === b.from.posture &&
      a.to.posture === b.to.posture &&
      a.from.type === b.from.type &&
      a.to.type === b.to.type &&
      a.before === b.before &&
      a.after === b.after &&
      alike(a, b)
    );
  }
}

/** The span that ends at a key, with the postures its passing ends read. */
function spanOf<Key extends { type: "stop" | "pass"; posture: object }>(
  keys: readonly Key[],
  index: number,
): ISpan<Key> {
  const from: Key = keys[index - 1]!;
  const to: Key = keys[index]!;
  return {
    from,
    to,
    before: from.type === "pass" ? keys[index - 2]?.posture : undefined,
    after: to.type === "pass" ? keys[index + 1]?.posture : undefined,
  };
}

interface ISpan<Key> {
  from: Key;
  to: Key;
  before: object | undefined;
  after: object | undefined;
}

interface IDecision<Key> {
  span: ISpan<Key>;
  /** The second the span was divided at. */
  time: number;
  /** How far into the span that second lies. */
  share: number;
  /** The posture fitted inside the span; absent when the span stays whole. */
  middle: Key | undefined;
}
