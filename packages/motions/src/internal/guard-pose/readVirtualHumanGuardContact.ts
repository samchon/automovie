import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { readHumanGuardStance } from "./readHumanGuardStance";

/** Read the virtual partner's contact frame from the entry proportions. */
export function readVirtualHumanGuardContact(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionFrameTarget {
  const measure: IAutoMovieBodyMeasure = context.body.measure;
  const range: number =
    0.9 * (measure.upperArm + measure.forearm) +
    0.5 * measure.shoulderHalfWidth;
  return {
    type: "world",
    transform: {
      position: AutoMovieEngineVector3.add(
        { ...context.entry.posture.root, y: measure.shoulderHeight },
        AutoMovieEngineVector3.scale(readHumanGuardStance(context).line, range),
      ),
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
}
