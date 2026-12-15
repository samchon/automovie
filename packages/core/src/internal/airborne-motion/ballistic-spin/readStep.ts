import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionBallistic } from "../../../motion/trajectory/AutoMovieCoreMotionBallistic";
import type { IMagnusStep } from "./IMagnusStep";

/** Read an owned position and its rate on the retained step. */
export function readStep(
  step: IMagnusStep,
  time: number,
): AutoMovieCoreMotionBallistic.IState {
  const t: number = time - step.start;
  if (t <= 0)
    return { position: { ...step.origin }, velocity: { ...step.velocity } };
  if (t >= step.width)
    return {
      position: { ...step.terminal.position },
      velocity: { ...step.terminal.velocity },
    };
  const u: number = t / step.width;
  const slope: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    step.quadratic,
    step.cubic,
    u,
  );
  return {
    position: AutoMovieCoreVector3.addScaled(
      step.origin,
      AutoMovieCoreVector3.addScaled(step.velocity, slope, u),
      t,
    ),
    velocity: AutoMovieCoreVector3.addScaled(
      AutoMovieCoreVector3.addScaled(step.velocity, slope, 2 * u),
      step.cubic,
      u * u,
    ),
  };
}
