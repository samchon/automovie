import type { IAutoMovieHumanPoseChannels } from "@automovie/interface";

import { HUMAN_POSE_AXIAL_CHANNELS } from "../pose-channels-data/HUMAN_POSE_AXIAL_CHANNELS";
import { HUMAN_POSE_FINGER_CHANNELS } from "../pose-channels-data/HUMAN_POSE_FINGER_CHANNELS";
import { HUMAN_POSE_INITIAL_CHANNELS } from "../pose-channels-data/HUMAN_POSE_INITIAL_CHANNELS";
import { HUMAN_POSE_TOE_CHANNELS } from "../pose-channels-data/HUMAN_POSE_TOE_CHANNELS";

/**
 * Canonical ordered Human pose channels. Each row identifies the dotted input
 * path, joint, clinical axis, sign and nominal bounds. Angular limits use
 * degrees and jaw limits use millimetres. A side placeholder expands to
 * anatomical left and right. A true final flag reflects the right-side sign
 * for a shared direction.
 *
 * `IAutoMovieHumanPose` names the source and grade of every bound at its field.
 * Bounds with decimals are the sexes' mean of the CDC normal range of motion at
 * ages 20 to 44 (Soucie et al. 2011). The rest are handbook norms and rig
 * conventions, not one person's reach.
 */
export const HUMAN_POSE_CHANNELS: readonly IAutoMovieHumanPoseChannels.Channel[] =
  ((): IAutoMovieHumanPoseChannels.Channel[] => {
    const rows: IAutoMovieHumanPoseChannels.Channel[] = [...HUMAN_POSE_INITIAL_CHANNELS];
    for (const [key, bone] of HUMAN_POSE_FINGER_CHANNELS)
      rows.push(
        [
          `arms.<side>.hand.${key}.mcpFlexion`,
          `<side>${bone}Proximal`,
          "flexion",
          1,
          0,
          80,
        ],
        [
          `arms.<side>.hand.${key}.mcpAbduction`,
          `<side>${bone}Proximal`,
          "abduction",
          1,
          -20,
          20,
        ],
        [
          `arms.<side>.hand.${key}.pipFlexion`,
          `<side>${bone}Intermediate`,
          "flexion",
          1,
          0,
          90,
        ],
        [
          `arms.<side>.hand.${key}.dipFlexion`,
          `<side>${bone}Distal`,
          "flexion",
          1,
          0,
          65,
        ],
      );
    rows.push(...HUMAN_POSE_AXIAL_CHANNELS);
    for (const [key, n] of HUMAN_POSE_TOE_CHANNELS)
      rows.push(
        [
          `legs.<side>.foot.${key}.mtpFlexion`,
          `<side>Toe${n}Proximal`,
          "flexion",
          1,
          -40,
          40,
        ],
        [
          `legs.<side>.foot.${key}.mtpAbduction`,
          `<side>Toe${n}Proximal`,
          "abduction",
          1,
          -10,
          10,
        ],
        [
          `legs.<side>.foot.${key}.pipFlexion`,
          `<side>Toe${n}Intermediate`,
          "flexion",
          1,
          0,
          35,
        ],
        [
          `legs.<side>.foot.${key}.dipFlexion`,
          `<side>Toe${n}Distal`,
          "flexion",
          1,
          0,
          60,
        ],
      );
    return rows;
  })();
