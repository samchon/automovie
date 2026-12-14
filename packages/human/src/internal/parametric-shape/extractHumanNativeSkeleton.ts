import type {
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { AutoMovieHumanF1Placement } from "../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanF1SegmentLengths } from "../../generation/AutoMovieHumanF1SegmentLengths";
import { AutoMovieHumanChainTopology } from "../../generation/internal/AutoMovieHumanChainTopology";
import { AutoMovieHumanHipSupportPlacement } from "../../generation/internal/AutoMovieHumanHipSupportPlacement";
import type { IHumanNativeSkeletonRest } from "./IHumanNativeSkeletonRest";

/**
 * Extract the exact skeleton rest configuration of the native field path as
 * one standalone operation: the segment-length chain, the hip support, and
 * the reference-pose frame composition, with no source law, loft or mesh
 * generated.
 *
 * This is the skeleton prefix of `AutoMovieHumanF1.nativeFrom`, mirrored
 * call for call in the same order (`AutoMovieHumanF1SegmentLengths.chain`,
 * then `AutoMovieHumanHipSupportPlacement.place` on the femur, then topology
 * admission and `AutoMovieHumanF1Placement.frames`), so the returned frames
 * are bit-identical to the frames the full native path composes for the same
 * fields. Chain scaling and hip placement are constant-work table edits and
 * the frame composition is one parent-first forward-kinematics traversal, so
 * one extraction stays far under the interactive budget of 1 ms; the tens of
 * milliseconds in `nativeFrom` are spent afterwards, in the per-family source
 * law generation that this extraction never invokes.
 *
 * Scope notes:
 * - The skeleton depends on `lengths` and `hipJointCentreBreadth` only.
 *   Wall, root, limb-caliper and breast-projection tissue fields never move
 *   a joint centre, so two field sets sharing those skeletal inputs extract
 *   the same frames.
 * - `nativeFrom`'s returned assembly overrides the `eye` frame with the
 *   wall-driven chamber transport (`buildHumanF1Native`), a datum shift
 *   downstream of the chain that belongs to surface evaluation, not to the
 *   skeleton. The extraction reproduces the chain-composed eye frame, as the
 *   skin preparation consumes it before that shift in the full path.
 *
 * @param fields Complete native material inputs; only `lengths` and
 *   `hipJointCentreBreadth` are read.
 * @returns The admitted scaled chain and the exact segment rest frames.
 */
export function extractHumanNativeSkeleton(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
): IHumanNativeSkeletonRest {
  const chain: readonly IAutoMovieHumanSegmentJoint[] =
    AutoMovieHumanHipSupportPlacement.place(
      fields,
      AutoMovieHumanF1SegmentLengths.chain(fields.lengths),
      "femur",
    );
  return {
    chain,
    frames: AutoMovieHumanF1Placement.frames(
      undefined,
      AutoMovieHumanChainTopology.admit(AutoMovieHumanF1Placing.CHAIN, chain),
    ),
  };
}
