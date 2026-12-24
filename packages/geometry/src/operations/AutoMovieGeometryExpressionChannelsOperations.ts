import { EXPRESSION_PRESET_CHANNELS as internalEXPRESSION_PRESET_CHANNELS } from "../internal/expression-channels/EXPRESSION_PRESET_CHANNELS";
import { FACIAL_CHANNEL_LAYOUT as internalFACIAL_CHANNEL_LAYOUT } from "../internal/expression-channels/FACIAL_CHANNEL_LAYOUT";
import { FACIAL_CHANNEL_PROJECTION as internalFACIAL_CHANNEL_PROJECTION } from "../internal/expression-channels/FACIAL_CHANNEL_PROJECTION";
import { flattenExpressionRecipe as internalflattenExpressionRecipe } from "../internal/expression-channels/flattenExpressionRecipe";
import { HUMAN_FACE_SHAPES as internalHUMAN_FACE_SHAPES } from "../internal/expression-channels/HUMAN_FACE_SHAPES";
import type { IFaceShapes as internalIFaceShapes } from "../internal/expression-channels/IFaceShapes";
import { projectFacialChannels as internalprojectFacialChannels } from "../internal/expression-channels/projectFacialChannels";
import { scaleFacialSides as internalscaleFacialSides } from "../internal/expression-channels/scaleFacialSides";

/** Shared expression channels operations. */
export namespace AutoMovieGeometryExpressionChannelsOperations {
  export const EXPRESSION_PRESET_CHANNELS = internalEXPRESSION_PRESET_CHANNELS;
  export const FACIAL_CHANNEL_LAYOUT = internalFACIAL_CHANNEL_LAYOUT;
  export const FACIAL_CHANNEL_PROJECTION = internalFACIAL_CHANNEL_PROJECTION;
  export const flattenExpressionRecipe = internalflattenExpressionRecipe;
  export const HUMAN_FACE_SHAPES = internalHUMAN_FACE_SHAPES;
  export type IFaceShapes = internalIFaceShapes;
  export const projectFacialChannels = internalprojectFacialChannels;
  export const scaleFacialSides = internalscaleFacialSides;
}
