import type {
  IAutoMovieHumanF1Engineering,
  IAutoMovieHumanF1NativeLaw,
} from "@automovie/interface";

import { humanF1EngineeringResolve } from "../internal/native-body/f1-engineering/humanF1EngineeringResolve";

/** Shared source-field conversion for the campaign's explicit engineering falsifiers. */
export namespace AutoMovieHumanF1Engineering {
  /**
   * Resolve the original five tape-driven engineering cases and distinct direct-field falsifiers.
   *
   * A bust tape target is not converted: it needs a change of the breast mound, which is split between the trunk's
   * tape hull, two reliefs and a rigid cap and has no single representation yet. "bust-only" therefore stays
   * explicitly unavailable with that diagnostic, and "all-site" scales the wall calipers and the cap's base by
   * their site ratios, checks every wall tape, and records the bust tape as the one unmet, named check. No
   * projection is solved and no wall caliper is changed to meet a bust target.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Full-field wall depth/breadth responses and recorded conditional limb priors are explicit; a bust target is reported as an unmet named check, because no representation exists to convert it, while calipers and skeleton stay as supplied.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One request table feeds one resolver and one typed capture handoff; the supplied evaluator reads the same native forward definitions without another part/loft solve.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An unconverted bust target stays explicit (unavailable for bust-only, a named residual for all-site). No caliper is relaxed, no margin is tuned, and combined site ends are not labelled a joint person percentile.
   * @evidence contracts/development/common.md#meaningful-documentation Names fixed input meanings, source-tape qualification, numerical tolerance and the separation of resolved fields from geometry acceptance.
   * @evidence contracts/development/implementation.md#efficient-algorithms A bounded case table with one tape reading per tape-driven case; each evaluator owns its native preparation cost, no whole skin is built here.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work One supplied F1 calibration/tape reading serves every request and remains immutable; the returned fields are the actual downstream capture inputs.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains the bounded case output and per-solve probes only; no source, reference file, global cache or process is owned.
   */
  export function resolve(
    base: IAutoMovieHumanF1NativeLaw.IFields,
    baseline: IAutoMovieHumanF1Engineering.IReading | null,
    measure: (fields: IAutoMovieHumanF1NativeLaw.IFields) => IAutoMovieHumanF1Engineering.IReading,
    tolerance: number,
  ): IAutoMovieHumanF1Engineering.IResolvedCase[] {
    return humanF1EngineeringResolve(base, baseline, measure, tolerance);
  }
}
