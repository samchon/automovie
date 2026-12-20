import { channelIsRotation as internalChannelIsRotation } from "../internal/scene-graph/resolve/channelIsRotation";
import { channelKey as internalChannelKey } from "../internal/scene-graph/resolve/channelKey";
import { deferPreparation as internalDeferPreparation } from "../internal/scene-graph/resolve/deferPreparation";
import { prepareEvaluateDrivenCurve as internalPrepareEvaluateDrivenCurve } from "../internal/scene-graph/resolve/prepareEvaluateDrivenCurve";

/** Shared scene graph operations. */
export namespace AutoMovieGeometrySceneGraphOperations {
  export const channelIsRotation = internalChannelIsRotation;
  export const channelKey = internalChannelKey;
  export const deferPreparation = internalDeferPreparation;
  export const prepareEvaluateDrivenCurve = internalPrepareEvaluateDrivenCurve;
}
