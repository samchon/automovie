import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IHumanModeBDiagnostics } from "./IHumanModeBDiagnostics";
import type { IHumanModeBResult } from "./IHumanModeBResult";

/**
 * Prepared Mode-B linear shape-basis evaluator over a fixed master topology
 * (`V(beta) = V_0 + sum_k beta_k B_k`) (#5154).
 */
export interface IHumanModeBEvaluator {
  /** Master mesh vertex count. */
  readonly vertexCount: number;

  /** Basis component names in evaluation order. */
  readonly names: readonly string[];

  /**
   * Evaluate `V(beta) = V_0 + sum_k beta_k B_k` from the neutral master rest
   * positions. When all weights are zero, `positions` copies the master rest
   * positions bit-identically and `identity` is true.
   *
   * @param weights Basis weights by component name; omitted names default to 0.
   * @param out Optional reused output buffer of length `>= 3 * vertexCount`.
   */
  evaluate(
    weights: ReadonlyMap<string, number> | Readonly<Record<string, number>>,
    out?: Float64Array,
  ): IHumanModeBResult;

  /**
   * Apply `sum_k beta_k B_k` additively on top of an already-evaluated base
   * position buffer (such as Mode-A wall positions) without allocating when
   * `out` is supplied. `out` may alias `basePositions` for in-place updates.
   *
   * @param basePositions Base rest positions in metres, length `3 * vertexCount`.
   * @param weights Basis weights by component name; omitted names default to 0.
   * @param out Optional output buffer of length `>= 3 * vertexCount`.
   * @param diagnostics Optional per-call work counter accumulator.
   */
  apply(
    basePositions: ArrayLike<number>,
    weights: ReadonlyMap<string, number> | Readonly<Record<string, number>>,
    out?: Float64Array,
    diagnostics?: IHumanModeBDiagnostics,
  ): IHumanModeBResult;

  /**
   * Apply active Mode-B components in place onto `outPositions`, appending
   * modified sparse vertices into `dirtyList` via `dirtyStamp` (or setting
   * `allDirty: true` when any dense component has nonzero weight).
   */
  applyActive?(
    outPositions: Float64Array,
    weights: ReadonlyMap<string, number> | Readonly<Record<string, number>>,
    dirtyStamp: Uint32Array,
    stampValue: number,
    dirtyList: Uint32Array,
    dirtyCount: number,
    diagnostics?: IHumanModeBDiagnostics,
  ): {
    readonly result: IHumanModeBResult;
    readonly dirtyCount: number;
    readonly allDirty: boolean;
  };

  /**
   * Export the basis components as `IAutoMovieMeshMorphTarget[]` compatible
   * with `@automovie/render`'s `#5149` CSR sparse GPU morph layout for
   * zero-upload GPU evaluation.
   */
  toMorphTargets(): IAutoMovieMeshMorphTarget[];
}
