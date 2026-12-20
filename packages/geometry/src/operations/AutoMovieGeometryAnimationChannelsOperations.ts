import { animatedLightProperties as internalAnimatedLightProperties } from "../internal/animation-channels/animatedLightProperties";
import { formatAnimationLightPointer as format } from "../internal/animation-channels/light-pointers/formatAnimationLightPointer";
import { isAnimatedLightProperty as admit } from "../internal/animation-channels/light-pointers/isAnimatedLightProperty";
import { parseAnimationLightPointer as parse } from "../internal/animation-channels/light-pointers/parseAnimationLightPointer";
import { canBlendDifference as internalCanBlendDifference } from "../internal/animation-channels/linear-channels/canBlendDifference";
import { prepareSlerpChannelValues as internalPrepareSlerpChannelValues } from "../internal/animation-channels/prepareSlerpChannelValues";

/** Shared animation channels operations. */
export namespace AutoMovieGeometryAnimationChannelsOperations {
  export const animatedLightProperties = internalAnimatedLightProperties;
  export const formatAnimationLightPointer = format;
  export const isAnimatedLightProperty = admit;
  export const parseAnimationLightPointer = parse;
  export const canBlendDifference = internalCanBlendDifference;
  export const prepareSlerpChannelValues = internalPrepareSlerpChannelValues;
}
