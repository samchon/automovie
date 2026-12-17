import type { IMotionCertificate } from "./IMotionCertificate";
import type { IMotionCertificateUncertain } from "./IMotionCertificateUncertain";
import type { IMotionMargin } from "./IMotionMargin";
import type { IMotionMarginProof } from "./IMotionMarginProof";
import type { IMotionSpan } from "./IMotionSpan";
import { coversMotionSpan } from "./coversMotionSpan";
import { proveMotionMargin } from "./proveMotionMargin";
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
 * hpp-core never finishes on shapes that touch. Here a gap in which a margin
 * changes by no more than its resolution is reported as uncertain, and the
 * search for a violation continues.
 *
 * The motion must be continuous over the span. It is read at `start` and
 * between the two ends but never at `end`, so a span can close at a jump.
 *
 * @param state What the margins read, prepared once per second sampled.
 */
export function certifyMotionMargins<State>(
  path: IMotionSpan,
  state: (time: number) => State,
  margins: readonly IMotionMargin<State>[],
): IMotionCertificate {
  const { start, end }: IMotionSpan = path;
  const proofs: IMotionMarginProof<State>[] = margins.map(
    (margin: IMotionMargin<State>, index: number) => ({
      index,
      margin,
      peak: margin.rate(start, end),
      proven: [],
    }),
  );
  let valid: readonly IMotionSpan[] = [{ start, end: start }];
  let uncertain: IMotionCertificateUncertain | undefined;
  let gap: IMotionSpan = path;
  let time: number = start;
  for (;;) {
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
          time,
          margin: value,
        };
      const own: IMotionSpan | undefined = proveMotionMargin(
        proof,
        path,
        gap,
        time,
        value,
      );
      proof.proven = uniteMotionSpan(proof.proven, own ?? gap);
      if (own === undefined) {
        uncertain ??= {
          success: false,
          type: "uncertain",
          index: proof.index,
          span: gap,
          margin: value,
        };
        continue;
      }
      if (own.end < needed.end) least = place;
      needed = {
        start: Math.max(needed.start, own.start),
        end: Math.min(needed.end, own.end),
      };
    }
    if (least !== 0)
      [proofs[0], proofs[least]] = [proofs[least]!, proofs[0]!];
    valid = uniteMotionSpan(valid, needed);
    if (coversMotionSpan(valid, path)) return uncertain ?? { success: true };
    gap = { start: valid[0]!.end, end: valid[1]?.start ?? end };
    time = gap.start + (gap.end - gap.start) / 2;
  }
}
