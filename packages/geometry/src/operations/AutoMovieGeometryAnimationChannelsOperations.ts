import type { IChannelFault as internalIChannelFault } from "../internal/animation-channels/IChannelFault";
import type { IChannelField as internalIChannelField } from "../internal/animation-channels/IChannelField";
import type { IChannelTarget as internalIChannelTarget } from "../internal/animation-channels/IChannelTarget";
import { SCENE_CHANNELS as internalSceneChannels } from "../internal/animation-channels/SCENE_CHANNELS";
import { SHOT_CHANNELS as internalShotChannels } from "../internal/animation-channels/SHOT_CHANNELS";
import { formatPointer as internalFormatPointer } from "../internal/animation-channels/formatPointer";
import { resolveChannel as internalResolveChannel } from "../internal/animation-channels/resolveChannel";
import { writeChannel as internalWriteChannel } from "../internal/animation-channels/writeChannel";

/** Animate any declared value of a record by its address. */
export namespace AutoMovieGeometryAnimationChannelsOperations {
  export type IChannelFault = internalIChannelFault;
  export type IChannelField = internalIChannelField;
  export type IChannelTarget = internalIChannelTarget;
  export const SCENE_CHANNELS = internalSceneChannels;
  export const SHOT_CHANNELS = internalShotChannels;
  export const formatPointer = internalFormatPointer;
  export const resolveChannel = internalResolveChannel;
  export const writeChannel = internalWriteChannel;
}
