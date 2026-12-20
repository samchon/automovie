import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import { prepareHumanExpression } from "../../internal/skin-rig/prepareHumanExpression";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";

/** Resolve expression joints and gaze in player order, once per action across cameras. */
export function prepareHumanCaptureSamples(
  prepared: IAutoMovieHumanPreparedSkin,
  actions: readonly IHumanCaptureAction[],
): Map<IHumanCaptureAction, IAutoMovieMotionSample> {
  const express: ReturnType<typeof prepareHumanExpression> =
    prepareHumanExpression(prepared.skeleton, prepared.model);
  const samples: Map<IHumanCaptureAction, IAutoMovieMotionSample> = new Map();
  for (const action of actions)
    samples.set(action, express(action.sample, action.visemes).sample);
  return samples;
}
