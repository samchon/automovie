import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";

/** Resolve expression joints and gaze in player order, once per action across cameras. */
export function prepareHumanCaptureSamples(
  prepared: IAutoMovieHumanPreparedSkin,
  actions: readonly IHumanCaptureAction[],
): Map<IHumanCaptureAction, IAutoMovieMotionSample> {
  const express: ReturnType<typeof AutoMovieEngineKinematics.prepareResolveExpressionJoints> =
    AutoMovieEngineKinematics.prepareResolveExpressionJoints(
      prepared.skeleton,
      prepared.model.expressionJoints ?? [],
      prepared.model.visemeJoints ?? [],
    );
  const look: ReturnType<typeof AutoMovieEngineKinematics.prepareResolveLookAt> =
    AutoMovieEngineKinematics.prepareResolveLookAt(prepared.model.lookAt);
  const samples: Map<IHumanCaptureAction, IAutoMovieMotionSample> = new Map();
  for (const action of actions)
    samples.set(action, look(express(action.sample, action.visemes)));
  return samples;
}
