import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BALANCE_HAT_CENTRE } from "./HUMAN_BALANCE_HAT_CENTRE";
import { HUMAN_BALANCE_HAT_MASS } from "./HUMAN_BALANCE_HAT_MASS";

/**
 * A posture with its head, arms and trunk tipped about the hips so their
 * centre moves the whole body's by `delta` (world, horizontal): the angle's
 * sine is the HAT centre's shift over its height above the hips, split
 * evenly between the spine and the chest. Forward flexion is a joint's first
 * angle and a lean to the body's right its second.
 */
export function prepareTippedHumanBalance(
  context: IAutoMovieMotionHumanActionContext,
): (
  posture: IAutoMovieMotionHumanPosture,
  delta: IAutoMovieVector3,
) => IAutoMovieMotionHumanPosture {
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const height: number = HUMAN_BALANCE_HAT_CENTRE *
    (m.shoulderHeight -
    m.hipHeight);
  function angle(shift: number): number {
    const sine: number = shift / (HUMAN_BALANCE_HAT_MASS * height);
    return (Math.asin(Math.max(-1, Math.min(1, sine))) * 180) / Math.PI;
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
    delta: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture => {
    const yaw: number = (posture.yaw * Math.PI) / 180;
    // The body's forward and left on the floor at its heading.
    const ahead: number = delta.x * Math.sin(yaw) + delta.z * Math.cos(yaw);
    const left: number = delta.x * Math.cos(yaw) - delta.z * Math.sin(yaw);
    const add: readonly [number, number, number] = [
      angle(ahead) / 2,
      angle(-left) / 2,
      0,
    ];
    function sum(
      held: readonly [number, number, number] | undefined,
    ): readonly [number, number, number] {
      return [
        (held?.[0] ?? 0) + add[0],
        (held?.[1] ?? 0) + add[1],
        (held?.[2] ?? 0) + add[2],
      ];
    }
    return {
      ...posture,
      joints: {
        ...posture.joints,
        spine: sum(posture.joints.spine),
        chest: sum(posture.joints.chest),
      },
    };
  };
}
