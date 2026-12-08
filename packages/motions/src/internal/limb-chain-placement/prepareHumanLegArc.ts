import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareRaiseHumanLegAnkle } from "../leg-placement/prepareRaiseHumanLegAnkle";

/*
 * Leg primitives: a foot kept on the floor, and a foot lifted and set down
 * somewhere else.
 *
 * A foot is a placement of its ankle and its rotation (HumanFoot), and
 * the leg is an effector goal solved by inverse kinematics. A planted foot
 * declares its toes' joint as the goal's contact, so where the ankle cannot
 * hold the foot flat the heel rises about the ball and the foot does not slide
 * (`humanFootHeelOff`). The knee bends over the foot: its hint is ahead of the
 * knee's rest place along the foot's own heading (Perry and Burnfield, Gait
 * Analysis, 2nd ed.).
 */

/**
 * A foot on its way from one placement to another: the ankle on the straight
 * line between them raised by `4 c s (1 - s)`, a parabola that leaves and
 * lands at the floor and peaks at the clearance `c` half way, and the
 * rotation turned by spherical interpolation.
 * Parameter from: The placement at ratio 0.
 * Parameter to: The placement at ratio 1.
 * Parameter clearance: The ankle's greatest rise, metres.
 * Returns: The reader of the placement from how far along, in [0, 1].
 */
export function prepareHumanLegArc(
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
  clearance: number,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const raise: (ankle: IAutoMovieVector3, ratio: number) => IAutoMovieVector3 =
    prepareRaiseHumanLegAnkle(clearance);
  const ankleAt: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.ankle, to.ankle);
  const rotationAt: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => {
    const s: number = Math.min(1, Math.max(0, ratio));
    return {
      ankle: raise(ankleAt(s), s),
      rotation: rotationAt(s),
    };
  };
}
