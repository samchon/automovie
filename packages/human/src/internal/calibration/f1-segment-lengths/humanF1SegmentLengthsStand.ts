import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../../native-body/f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { standHumanSkeletonChain } from "../../native-body/segment-lengths/standHumanSkeletonChain";

/**
 * Stand an F1-topology chain on the floor so the ankle centre keeps F1's
 * reference standing height (`standHumanSkeletonChain`).
 */
export function humanF1SegmentLengthsStand(
  chain: readonly IAutoMovieHumanSegmentJoint[],
): readonly IAutoMovieHumanSegmentJoint[] {
  if (chain === HUMAN_F1_SEGMENT_LENGTH_SPEC.chain) return chain;
  return standHumanSkeletonChain(
    chain,
    HUMAN_F1_SEGMENT_LENGTH_SPEC.referenceAnkleHeightMm,
  );
}
