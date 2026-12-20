import { AutoMovieGeometryGazeAimOperations } from "@automovie/geometry";
import { GAZE_CHANNELS } from "./GAZE_CHANNELS";

import type { IGazePreset } from "./IGazePreset";

const GAZE_PRESET_CHANNELS = AutoMovieGeometryGazeAimOperations.GAZE_PRESET_CHANNELS;

export const GAZE_PRESETS: readonly IGazePreset[] = (
  ["lookUp", "lookDown", "lookLeft", "lookRight"] as const
).map((preset): IGazePreset => {
  const factors: (number | undefined)[] = [];
  for (const [channel, factor] of GAZE_PRESET_CHANNELS[preset])
    factors[GAZE_CHANNELS.indexOf(channel)] = factor;
  return { preset, factors };
});
