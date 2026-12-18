import type { IMotionCertificate } from "./IMotionCertificate";
import type { IMotionMargin } from "./IMotionMargin";
import type { IMotionMarginProof } from "./IMotionMarginProof";
import type { IMotionSpan } from "./IMotionSpan";
import { coversMotionSpan } from "./coversMotionSpan";
import { intersectMotionSpans } from "./intersectMotionSpans";
import { prepareProveMotionMargin } from "./prepareProveMotionMargin";
import { uniteMotionSpan } from "./uniteMotionSpan";

/**
 * Prove that no margin becomes negative between two seconds.
 *
 * Each read of a margin proves the seconds around it that the margin cannot
 * cross. Every margin keeps the spans it has proven and is read again only
 * where they leave a gap. The next second is the middle of the first gap. The
 * margin that proved least is read first there, which shortens the span the
 * others must still prove.
 *
 * hpp-core's `Dichotomy::validateStraightPath`,
 * `ContinuousValidation::validateIntervals` and
 * `BodyPairCollision::validateConfiguration`, `src/continuous-validation/` and
 * `include/hpp/core/continuous-validation.hh` at commit
 * bc815168ed1b95608acf4d42c659827a5fc79ba0 (BSD-2-Clause, Copyright (c) 2014,
 * 2015, 2016, 2018 CNRS, Florent Lamiraux, Joseph Mirabel and Diane Bury).
 *
 * hpp-core never finishes on shapes that touch. Here the first gap in which a
 * margin changes by no more than its resolution ends the search as uncertain,
 * as hpp-core ends at the first failure.
 *
 * The motion must be continuous over the span. It is read at `start` and
 * between the two ends but never at `end`, so a span can close at a jump.
 *
 * @param state What the margins read, prepared once per second sampled.
 * @param retained The spans each margin has already proven and no change has
 *   touched since, as a failed certificate returns them. None when absent.
 */
export function certifyMotionMargins<State>(
  path: IMotionSpan,
  state: (time: number) => State,
  margins: readonly IMotionMargin<State>[],
  retained?: readonly (readonly IMotionSpan[])[],
): IMotionCertificate {
  const { start, end }: IMotionSpan = path;
  const proofs: IMotionMarginProof<State>[] = margins.map(
    (margin: IMotionMargin<State>, index: number) => ({
      index,
      margin,
      prove: prepareProveMotionMargin(margin, path),
      proven: retained?.[index] ?? [],
    }),
  );
  // Searching moves the proofs, so a failure reads them by their place.
  const listed: readonly IMotionMarginProof<State>[] = [...proofs];
  const proven = (): (readonly IMotionSpan[])[] =>
    listed.map((proof: IMotionMarginProof<State>) => proof.proven);
  let valid: readonly IMotionSpan[] = proofs.reduce(
    (spans: readonly IMotionSpan[], proof: IMotionMarginProof<State>) =>
      intersectMotionSpans(spans, proof.proven),
    [path],
  );
  while (!coversMotionSpan(valid, path)) {
    const opened: boolean = valid[0]?.start === start;
    const gap: IMotionSpan = opened
      ? { start: valid[0]!.end, end: valid[1]?.start ?? end }
      : { start, end: valid[0]?.start ?? end };
    const time: number = opened
      ? gap.start + (gap.end - gap.start) / 2
      : start;
    let needed: IMotionSpan = gap;
    let least: number = 0;
    let sampled: { state: State } | undefined;
    for (const [place, proof] of proofs.entries()) {
      if (coversMotionSpan(proof.proven, needed)) continue;
      sampled ??= { state: state(time) };
      const value: number = proof.margin.read(sampled.state, time);
      if (value < 0)
        return {
          success: false,
          type: "violated",
          index: proof.index,
          span: gap,
          time,
          margin: value,
          proven: proven(),
        };
      const own: IMotionSpan | undefined = proof.prove(
        sampled.state,
        gap,
        time,
        value,
      );
      if (own === undefined)
        return {
          success: false,
          type: "uncertain",
          index: proof.index,
          span: gap,
          margin: value,
          proven: proven(),
        };
      proof.proven = uniteMotionSpan(proof.proven, own);
      if (own.end < needed.end) least = place;
      needed = {
        start: Math.max(needed.start, own.start),
        end: Math.min(needed.end, own.end),
      };
    }
    if (least !== 0)
      [proofs[0], proofs[least]] = [proofs[least]!, proofs[0]!];
    valid = uniteMotionSpan(valid, needed);
  }
  return { success: true };
}
