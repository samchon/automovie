import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { humanF1PlacementFrames } from "../../native-body/f1-placement/humanF1PlacementFrames";
import { HUMAN_F1_PLACING_CHAIN } from "../../native-body/f1-placing/HUMAN_F1_PLACING_CHAIN";

/**
 * The chain standing on the floor: its root, the pelvis, moved along the vertical so the ankle's centre keeps f1's height over the floor.
 * The pelvis's height is derived, not stored. Below the ankle the foot's joints and datums spread along and across its sole, never off
 * it, so the sole stays on the floor with the ankle; a longer or shorter leg moves the pelvis, not the feet. A chain whose ankle stands
 * at f1's height is returned as given.
 *
 * @param chain The person's chain after its segment lengths.
 * @returns The chain with its root at the person's height.
 */
export function humanF1SegmentLengthsStand(
  chain: readonly IAutoMovieHumanSegmentJoint[],
): readonly IAutoMovieHumanSegmentJoint[] {
  if (chain === HUMAN_F1_PLACING_CHAIN) return chain;
  const drop: number =
    ANKLE -
    humanF1PlacementFrame("foot", humanF1PlacementFrames(undefined, chain)).origin[1]!;
  if (drop === 0) return chain;
  return chain.map(
    (joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint =>
      joint.parent === null
        ? {
            ...joint,
            offset: [
              joint.offset[0],
              joint.offset[1] + drop,
              joint.offset[2],
            ],
          }
        : joint,
  );
}

/**
 * f1's ankle centre's height over the floor, mm: the foot's origin in the reference.
 */
const ANKLE: number = humanF1PlacementFrame("foot").origin[1]!;
