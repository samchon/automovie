import type {
  AutoMovieArkitChannel,
  AutoMovieExpressionPreset,
} from "@automovie/interface";

import { GAZE_PRESET_CHANNELS } from "../../internal/gaze-aim/GAZE_PRESET_CHANNELS";

/**
 * The ARKit eye channels each gaze preset expands to, with the factor its
 * intensity is multiplied by.
 *
 * Looking left turns the left eye outward and the right eye inward, and looking
 * right the reverse; up and down move both eyes alike. The viewer's morph
 * expansion and {@link prepareResolveLookAt}'s eye-bone expansion both read this table,
 * so a gaze preset means the same channels whether it lands on morphs or on
 * bones.
 */
export const AutoMovieCoreGazePresetChannels: Readonly<
  Record<
    Extract<
      AutoMovieExpressionPreset,
      "lookUp" | "lookDown" | "lookLeft" | "lookRight"
    >,
    readonly (readonly [AutoMovieArkitChannel, number])[]
  >
> = GAZE_PRESET_CHANNELS;
