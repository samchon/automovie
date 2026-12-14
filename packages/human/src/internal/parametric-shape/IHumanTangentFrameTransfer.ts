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
   */
  transfer(
    positions: ArrayLike<number>,
    normals: ArrayLike<number>,
    identity?: boolean,
  ): readonly IHumanTangentFrameTargetDelta[];
}
