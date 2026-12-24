import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import { prepareHumanExpression } from "../../internal/skin-rig/prepareHumanExpression";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureSamples } from "./IHumanCaptureSamples";

/**
 * Resolve the expression, its joints and the gaze in player order, once per action
 * across cameras. The isolated shape of an action weighs 1.
 */
export function prepareHumanCaptureSamples(
  prepared: IAutoMovieHumanPreparedSkin,
  actions: readonly IHumanCaptureAction[],
): IHumanCaptureSamples {
  const express: ReturnType<typeof prepareHumanExpression> =
    prepareHumanExpression(prepared.skeleton, prepared.model);
  const samples: Map<IHumanCaptureAction, IAutoMovieMotionSample> = new Map();
  const weights: Map<IHumanCaptureAction, ReadonlyMap<string, number>> = new Map();
  for (const action of actions) {
    const face: ReturnType<typeof express> = express(action.sample, action.visemes);
    if (action.target !== undefined) face.weights.set(action.target, 1);
    samples.set(action, face.sample);
    weights.set(action, face.weights);
  }
  return { samples, weights };
}
