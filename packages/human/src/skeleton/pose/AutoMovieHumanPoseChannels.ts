import type { IAutoMovieHumanPoseChannels } from "@automovie/interface";

import { HUMAN_POSE_CHANNELS } from "../../internal/joint/pose-channels/HUMAN_POSE_CHANNELS";

/**
 * Canonical ordered Human pose channels. Each row identifies the dotted input
 * path, joint, clinical axis, sign and nominal bounds. Angular limits use
 * degrees and jaw limits use millimetres. A side placeholder expands to
 * anatomical left and right. A true final flag reflects the right-side sign
 * for a shared direction.
 */
export const AutoMovieHumanPoseChannels: readonly IAutoMovieHumanPoseChannels.Channel[] =
  HUMAN_POSE_CHANNELS;
