import type { IAutoMovieExpressionJoint } from "@automovie/interface";

import { HUMAN_EYE_TURN } from "./HUMAN_EYE_TURN";

/** How the channels of the gaze turn each eye, over its whole range of motion. */
export const HUMAN_GAZE_JOINTS: readonly IAutoMovieExpressionJoint[] = (
  [["leftEye", "Left", 1], ["rightEye", "Right", -1]] as const
).flatMap(([joint, side, outward]): readonly IAutoMovieExpressionJoint[] => [
  { channel: `eyeLookDown${side}`, joint, flexion: HUMAN_EYE_TURN.down, abduction: 0, twist: 0 },
  { channel: `eyeLookUp${side}`, joint, flexion: -HUMAN_EYE_TURN.up, abduction: 0, twist: 0 },
  { channel: `eyeLookOut${side}`, joint, flexion: 0, abduction: 0, twist: outward * HUMAN_EYE_TURN.outer },
  { channel: `eyeLookIn${side}`, joint, flexion: 0, abduction: 0, twist: -outward * HUMAN_EYE_TURN.inner },
]);
