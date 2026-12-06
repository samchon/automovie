import type { IAutoMovieJointLimitClinical, IAutoMovieJointAxes, IAutoMovieQuaternion } from "@automovie/interface";
import { prepareDecomposeJointRotation } from "../pose-resolution/prepareDecomposeJointRotation";
import { prepareJointToQuaternion } from "../pose-resolution/prepareJointToQuaternion";
import { swingConeAngle } from "../joint-rom/swingConeAngle";
import { prepareSwingConeBlend } from "../joint-rom/prepareSwingConeBlend";

import type { IClinicalAngles } from "./IClinicalAngles";
import { prepareBoxed } from "./prepareBoxed";

/**
 * Prepare an articulation held within clinical boxes on its axes: each angle
 * within its box (an axis without a box held at 0) and, under a combined swing
 * cap, the flexion and abduction move toward the box point nearest neutral
 * until their swing meets the cap.
 */
export function prepareClinical(
  constraint: IAutoMovieJointLimitClinical["constraint"],
  axes: IAutoMovieJointAxes,
): (q: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  const decompose: (q: IAutoMovieQuaternion) => IClinicalAngles =
    prepareDecomposeJointRotation(axes);
  const compose: (angles: IClinicalAngles) => IAutoMovieQuaternion =
    prepareJointToQuaternion(axes);
  const flexion: (angle: number) => number = prepareBoxed(constraint.flexion);
  const abduction: (angle: number) => number = prepareBoxed(
    constraint.abduction,
  );
  const twist: (angle: number) => number = prepareBoxed(constraint.twist);
  const cap: number | null = constraint.swingDeg ?? null;
  const neutralFlexion: number = flexion(0);
  const neutralAbduction: number = abduction(0);
  if (
    cap !== null &&
    swingConeAngle(neutralFlexion, neutralAbduction) >
      cap
  )
    throw new RangeError(
      "A chain's clinical joint boxes do not meet its swing cap.",
    );
  const blend: ((flexion: number, abduction: number) => number) | undefined =
    cap === null
      ? undefined
      : prepareSwingConeBlend(
          neutralFlexion,
          neutralAbduction,
          cap,
        );
  return (q: IAutoMovieQuaternion): IAutoMovieQuaternion => {
    const read: IClinicalAngles = decompose(q);
    const held: IClinicalAngles = {
      ...read,
      flexion: flexion(read.flexion),
      abduction: abduction(read.abduction),
      twist: twist(read.twist),
    };
    const share: number = blend?.(held.flexion, held.abduction) ?? 1;
    if (share < 1) {
      held.flexion = neutralFlexion + (held.flexion - neutralFlexion) * share;
      held.abduction =
        neutralAbduction + (held.abduction - neutralAbduction) * share;
    }
    if (
      held.flexion === read.flexion &&
      held.abduction === read.abduction &&
      held.twist === read.twist
    )
      return q;
    return compose(held);
  };
}
