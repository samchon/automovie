import { VISEME_PRESETS } from "../rig/VISEME_PRESETS";
import { EXPRESSION_PRESET_CHANNELS } from "./EXPRESSION_PRESET_CHANNELS";
import type { IFaceShapes } from "./IFaceShapes";

/** The shapes of a person's face, for the caller that shows a person. */
export const HUMAN_FACE_SHAPES: IFaceShapes = {
  presets: EXPRESSION_PRESET_CHANNELS,
  mouths: VISEME_PRESETS,
};
