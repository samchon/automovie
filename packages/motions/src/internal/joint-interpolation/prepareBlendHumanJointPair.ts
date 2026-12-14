import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreSwingTwistRange,
} from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";
import { prepareBlendHumanJointClipped } from "./prepareBlendHumanJointClipped";
import { prepareBlendHumanJointReadRotation } from "./prepareBlendHumanJointReadRotation";
import { prepareBlendHumanJointRotationOf } from "./prepareBlendHumanJointRotationOf";

/**
 * One joint's endpoint pairs' readers, its branch prepared once: a joint with
 * a fixed freedom (no frame) blends its angles linearly; a ball joint on the
 * shorter arc of its two rotations, or inside its swing-twist range where it
 * declares one (`AutoMovieCoreSwingTwistRange.prepareBlend`).
 * Parameter frame: The joint's blend frame, null for a joint with a fixed
 * freedom.
 * Returns: The stage of an endpoint pair, giving the reader at a ratio.
 */
export function prepareBlendHumanJointPair(
  frame: IHumanJointBlendFrame | null,
): (
  from: readonly [number, number, number],
  to: readonly [number, number, number],
) => (ratio: number) => readonly [number, number, number] {
  if (frame === null)
    return (
      from: readonly [number, number, number],
      to: readonly [number, number, number],
    ): ((ratio: number) => readonly [number, number, number]) =>
      prepareBlendHumanJointClipped(from, to, (at: number): readonly [number, number, number] => [
        from[0] + (to[0] - from[0]) * at,
        from[1] + (to[1] - from[1]) * at,
        from[2] + (to[2] - from[2]) * at,
      ]);
  const { constraint, range }: IHumanJointBlendFrame = frame;
  const rotationOf: ReturnType<typeof prepareBlendHumanJointRotationOf> =
    prepareBlendHumanJointRotationOf(frame);
  const read: ReturnType<typeof prepareBlendHumanJointReadRotation> =
    prepareBlendHumanJointReadRotation(frame);
  if (constraint === null || range === undefined)
    return (
      from: readonly [number, number, number],
      to: readonly [number, number, number],
    ): ((ratio: number) => readonly [number, number, number]) => {
    const turn: (ratio: number) => IAutoMovieQuaternion =
        AutoMovieCoreQuaternion.prepareSlerp(
          rotationOf(from),
          rotationOf(to),
        );
    return prepareBlendHumanJointClipped(
      from,
      to,
      (at: number): readonly [number, number, number] =>
        read(AutoMovieCoreQuaternion.normalize(turn(at))),
    );
  };
  const blend: ReturnType<typeof AutoMovieCoreSwingTwistRange.prepareBlend> =
    AutoMovieCoreSwingTwistRange.prepareBlend(constraint, range);
  return (
    from: readonly [number, number, number],
    to: readonly [number, number, number],
  ): ((ratio: number) => readonly [number, number, number]) => {
    const turn: (ratio: number) => IAutoMovieQuaternion = blend(
      rotationOf(from),
      rotationOf(to),
    );
    return prepareBlendHumanJointClipped(
      from,
      to,
      (at: number): readonly [number, number, number] => read(turn(at)),
    );
  };
}
