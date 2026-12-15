import type { IHumanTangentFrameDiagnostics } from "./IHumanTangentFrameDiagnostics";
import type { IHumanTangentFrameTargetDelta } from "./IHumanTangentFrameTargetDelta";

/**
 * Prepared tangent-frame morph-delta transporter over one fixed master
 * topology (#5154).
 *
 * Encodes each facial, eyelid, lip, jaw or corrective morph delta once in its
 * vertex's neutral local tangent-bitangent-normal (TBN) basis with local metric
 * edge lengths, then reconstructs rotated and anisotropically scaled world
 * deltas in O(|active vertices| + |nnz|) per slider update with zero
 * steady-state allocations.
 */
export interface IHumanTangentFrameTransfer {
  /** Number of morph targets managed by this transporter. */
  readonly targetCount: number;

  /** Ascending union of master vertex indices moved by any managed target. */
  readonly activeVertices: Uint32Array;

  /** Total target entries across all managed morph targets. */
  readonly totalEntries: number;

  /**
   * Reconstruct transported morph target deltas on a reshaped master surface.
   *
   * When `identity` is true, returns the exact neutral target deltas
   * bit-identically with zero arithmetic. Returned typed arrays are reused
   * across calls.
   *
   * @param positions Reshaped rest vertex positions in metres.
   * @param normals Reshaped unit vertex normals (area-weighted).
   * @param identity Optional zero-edit flag enabling the verbatim copy fast path.
   * @param diagnostics Optional per-call work counter accumulator.
   */
  transfer(
    positions: ArrayLike<number>,
    normals: ArrayLike<number>,
    identity?: boolean,
    diagnostics?: IHumanTangentFrameDiagnostics,
  ): readonly IHumanTangentFrameTargetDelta[];

  /**
   * Reconstruct transported morph deltas only for active vertices whose
   * position, normal, or 1-ring neighborhood moved (`affectedVertices`),
   * restoring previously deformed vertices that returned to neutral and
   * skipping untouched targets completely.
   */
  transferActive?(
    positions: ArrayLike<number>,
    normals: ArrayLike<number>,
    affectedVertices: Uint32Array,
    affectedCount: number,
    diagnostics?: IHumanTangentFrameDiagnostics,
  ): readonly IHumanTangentFrameTargetDelta[];
}
