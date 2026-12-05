import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionBallistic } from "../../../motion/AutoMovieEngineMotionBallistic";

import type { IMagnusStep } from "./IMagnusStep";

/** Read an owned position and its rate on the retained step. */
export function readStep(
  step: IMagnusStep,
  time: number,
): AutoMovieEngineMotionBallistic.IState {
  const t: number = time - step.start;
  if (t <= 0)
    return { position: { ...step.origin }, velocity: { ...step.velocity } };
  if (t >= step.width)
    return {
      position: { ...step.terminal.position },
      velocity: { ...step.terminal.velocity },
    };
  const u: number = t / step.width;
  const slope: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    step.quadratic,
    step.cubic,
    u,
  );
  return {
    position: AutoMovieEngineVector3.addScaled(
      step.origin,
      AutoMovieEngineVector3.addScaled(step.velocity, slope, u),
      t,
    ),
    velocity: AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(step.velocity, slope, 2 * u),
      step.cubic,
      u * u,
    ),
  };
}
