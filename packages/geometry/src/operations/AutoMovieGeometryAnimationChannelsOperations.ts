import { animatedLightProperties as internalAnimatedLightProperties } from "../internal/animation-channels/animatedLightProperties";
import { canBlendDifference as internalCanBlendDifference } from "../internal/animation-channels/linear-channels/canBlendDifference";
import { prepareSlerpChannelValues as internalPrepareSlerpChannelValues } from "../internal/animation-channels/prepareSlerpChannelValues";

/** Shared animation channels operations. */
export namespace AutoMovieGeometryAnimationChannelsOperations {
  export const animatedLightProperties = internalAnimatedLightProperties;
  export const canBlendDifference = internalCanBlendDifference;
  export const prepareSlerpChannelValues = internalPrepareSlerpChannelValues;
}
