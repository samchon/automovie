import type { IAutoMovieHumanF1Placement, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";


/**
 * The invocation's segment chain in the figure's frame, with its pose applied once.
 * The stored chain without a pose retains the shared reference frames exactly.
 *
 * @param pose Joint rotations replacing the supplied chain's reference rotations.
 * @param chain Relative segment frames; absent, the stored f1 chain.
 * @evidence contracts/development/implementation.md#principled-implementation SegmentFrame.world composes this chain's parent transforms and the supplied joint rotations once; the stored unposed input reuses its exact reference result.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One reference-identity branch precedes the existing frame composer.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No segment is inferred, rescaled or replaced by the stored chain when an invocation supplies one.
 * @evidence contracts/development/common.md#meaningful-documentation Names relative-chain input, figure-frame output and single pose application.
 * @evidence contracts/development/implementation.md#efficient-algorithms The unchanged stored reference is constant work; other inputs retain SegmentFrame.world's one traversal of the chain and frame map.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Only the identical stored chain with no pose reuses REFERENCE; a supplied chain is composed independently.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns the reference map or a call-owned map; no new module cache or process is retained.
 */
export function humanF1PlacementFrames(
  pose?: IAutoMovieHumanF1Placement.IPose,
  chain: readonly IAutoMovieHumanSegmentJoint[] = HUMAN_F1_PLACING_CHAIN,
): IAutoMovieHumanF1Placement.IFrames {
  return pose === undefined && chain === HUMAN_F1_PLACING_CHAIN
    ? HUMAN_F1_PLACEMENT_REFERENCE
    : humanSegmentFrameWorld(
        chain,
        pose ?? ((): undefined => undefined),
      );
}
