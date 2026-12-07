import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadTape,
  IAutoMovieHumanHeadTapeSource,
} from "@automovie/interface";

import { humanHeadTapeClose } from "../internal/head/head-tape/humanHeadTapeClose";
import { humanHeadTapeMaximum } from "../internal/head/head-tape/humanHeadTapeMaximum";

/**
 * Close the public tape on a numerically maximizing actual source path.
 * ANSUR's above-brow/ear, front-higher/no-side-tilt protocol defines the
 * admissible planes. Closure fixes the existing G datum as an explicit anterior
 * brow-seat placement convention and searches the upper-head original above its
 * Me handover, subject to actual ear inequalities. Neither datum is an
 * additional measured personal tape landmark. Search is a bounded numerical
 * observation, not an interval/global optimality proof.
 *
 * @evidence contracts/common.md#principled-implementation Searches permitted planes on the actual native original and solves one retained cranial fullness family against the independent public tape, using source derivatives and the engine length owner.
 * @evidence contracts/common.md#clear-and-simple-design The caller owns the actual source family and ear attachment datums; this owner returns the selected original part and its measured witness together.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No horizontal proxy, reference-fitted tilt, cohort target, mesh or silent target clamp closes the input. Missing brackets, unresolved source paths and an active artificial cranial boundary fail explicitly.
 * @evidence contracts/common.md#meaningful-documentation States protocol constraints, numerical search limits, factory preservation duties and the distinction between actual numerical closure and a global certificate.
 * @evidence contracts/performance.md#efficient-algorithms Each bounded scalar trial creates one original part and one reusable reader; path search has at most512 plane evaluations and scalar closure at most40 trials.
 * @evidence contracts/performance.md#reuse-equivalent-work A trial's admitted source serves every plane; the final chosen actual part is returned to production instead of regenerated from metadata.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The closure retains only its current scalar bracket, selected trial and numerical witness; temporary sources/paths are call-owned and there is no global cache.
 */
export namespace AutoMovieHumanHeadTape {
  /**
   * Close the retained1.6..6 cranial diagonal-transfer family on its actual
   * tape. The factory must preserve all four guide curves, public calipers and
   * the original neck/face field below nasion while changing cranial fullness.
   * Ear attachment points must come from that unchanged material region.
   * Existing G supplies the fixed anterior-seat convention independently of the
   * tape target; Me bounds upper-source ownership, not a tape measure.
   *
   * Cost: every residual is a member whose path maximum needs many complete
   * path measurements. The closure therefore tracks the maximum by
   * continuation between members and certifies only the final member with the
   * complete search (see `solve`), instead of scanning every member completely;
   * the public target, the 1e-8 mm allowance and every refusal are unchanged,
   * and a failed certification repeats the former complete procedure.
   *
   * @evidence contracts/common.md#principled-implementation A sign-changing scalar bracket and safeguarded secants solve the numerically maximizing native-source length against plan.tape; the existing1.6..6 representation range is not a cohort measurement.
   * @evidence contracts/common.md#clear-and-simple-design The actual factory owns shape authoring and this function returns its selected source with the measured witness.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts It does not modify the target, calipers, lower source or ear datums, and an unavailable bracket is not silently saturated at a family end.
   * @evidence contracts/common.md#meaningful-documentation States the source factory's preservation contract, anatomical region and numerical/global-certificate limits.
   * @evidence contracts/performance.md#efficient-algorithms Two bracket members and at most40 source/maximum trials; each trial reuses one original reader and no loft is constructed.
   * @evidence contracts/performance.md#reuse-equivalent-work The chosen actual source is retained directly; scalar trials share immutable public input and attachment data.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Only the bracket and selected trial remain retained during solving; the final caller owns the returned source/witness.
   */
  export function close(
    plan: IAutoMovieHumanHeadLayout,
    factory: IAutoMovieHumanHeadTape.CloseFactory,
    attachments: readonly IAutoMovieHumanHeadTape.P2[],
  ): IAutoMovieHumanHeadTape.IResult {
    return humanHeadTapeClose(plan, factory, attachments);
  }

  /**
   * Numerically maximize regular front-higher/no-side-tilt cranial paths.
   *
   * @evidence contracts/common.md#principled-implementation Actual plane anchors range above glabella and within the retained cranial region; both ear attachment inequalities are checked in world sagittal coordinates before original-source integration.
   * @evidence contracts/common.md#clear-and-simple-design The best admitted coarse start at each posterior-coordinate column receives simplex refinement under one shared evaluation budget, avoiding a single basin selected only by the longest coarse sample.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Only explicit range/anatomical exclusions and the original crown-pole endpoint are skipped. All producer, callback, getter, source/frame and quadrature errors propagate unchanged. An active artificial boundary or exhausted search resolution is refused; numerical search is not a global certificate.
   * @evidence contracts/common.md#meaningful-documentation States region, protocol inequalities, regular-path restriction and explicit numerical resolution.
   * @evidence contracts/performance.md#efficient-algorithms At most512 attempted plane measurements, each reusing the same admitted source and shared quadrature.
   * @evidence contracts/performance.md#reuse-equivalent-work Scalar closure can supply the previous optimum as an additional seed; all members borrow identical original scalar preparations.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The call retains only its best witness, source reader and scalar counters; no evaluated-plane or geometry cache survives.
   */
  export function maximum(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    region: IAutoMovieHumanHeadTape.MaximumRegion,
    attachments: readonly IAutoMovieHumanHeadTape.P2[],
    seed?: IAutoMovieHumanHeadTape.MaximumSeed,
  ): IAutoMovieHumanHeadTape.IPath {
    return humanHeadTapeMaximum(reader, region, attachments, seed);
  }
}
