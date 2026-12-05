import { AutoMovieHumanPoseChannels } from "../../joint/pose-channels/AutoMovieHumanPoseChannels";

/**
 * Positive nominal hip extension allowance in clinical degrees. Derived from
 * the negative lower bound of the canonical hip flexion channel.
 */
export const HUMAN_PELVIC_SHARE_EXTENSION: number = -AutoMovieHumanPoseChannels.find(
  (row): boolean => row[0] === "legs.<side>.hip.flexion",
)![4];
