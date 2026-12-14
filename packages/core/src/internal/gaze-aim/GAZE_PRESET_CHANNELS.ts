import type {
  AutoMovieArkitChannel,
  AutoMovieExpressionPreset,
} from "@automovie/interface";

export const GAZE_PRESET_CHANNELS: Readonly<
  Record<
    Extract<
      AutoMovieExpressionPreset,
      "lookUp" | "lookDown" | "lookLeft" | "lookRight"
    >,
    readonly (readonly [AutoMovieArkitChannel, number])[]
  >
> = {
  lookUp: [
    ["eyeLookUpLeft", 1],
    ["eyeLookUpRight", 1],
  ],
  lookDown: [
    ["eyeLookDownLeft", 1],
    ["eyeLookDownRight", 1],
  ],
  lookLeft: [
    ["eyeLookOutLeft", 1],
    ["eyeLookInRight", 1],
  ],
  lookRight: [
    ["eyeLookInLeft", 1],
    ["eyeLookOutRight", 1],
  ],
};
