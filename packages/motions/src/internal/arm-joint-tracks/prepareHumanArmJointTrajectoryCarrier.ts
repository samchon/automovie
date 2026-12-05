import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { HumanArmJointTrajectoryReader } from "./HumanArmJointTrajectoryReader";
import type { IHumanArmJointTrajectoryCarrier } from "./IHumanArmJointTrajectoryCarrier";
import type { IHumanArmJointTrajectoryInput } from "./IHumanArmJointTrajectoryInput";
import { prepareHumanArmJointCarry } from "../arm-trajectory/prepareHumanArmJointCarry";
import { prepareHumanArmJointTrajectory } from "./prepareHumanArmJointTrajectory";

/**
 * A plan's joint-space carrier: a plan that carries its arms by
 * `prepareHumanArmJointCarry` inside its posture carries them through
 * this instead. Its `prepare` solves the knot trajectory from the plan's own
 * carry inputs over the stretches the law carries on, and the posture takes its
 * reader, which reads no held angles; without it every carry is the joint-space
 * carry of its instant, and the law gives its held angles.
 * Parameter body: The body.
 * Returns: The carrier.
 */
export function prepareHumanArmJointTrajectoryCarrier(
  body: IAutoMovieMotionHumanBody,
): IHumanArmJointTrajectoryCarrier {
  const carry: ReturnType<typeof prepareHumanArmJointCarry> =
    prepareHumanArmJointCarry(body);
  return {
    carry: (
      input: IHumanArmJointTrajectoryInput,
    ): IAutoMovieMotionHumanPosture =>
      carry(
        input.posture,
        input.held,
        input.weight,
        input.planned,
      ),
    prepare: (
      stretches: readonly (readonly [number, number])[],
      input: (t: number) => IHumanArmJointTrajectoryInput | undefined,
      shown: (t: number) => IAutoMovieMotionHumanPosture,
    ): HumanArmJointTrajectoryReader => {
      // A time the plan does not carry at shows the arms as the posture gives
      // them, the carried arms those of the first stretch's middle.
      const first: readonly [number, number] | undefined = stretches.find(
        ([a, b]: readonly [number, number]): boolean => b > a,
      );
      const sides: readonly AutoMovieHumanSide[] =
        first === undefined
          ? []
          : (input((first[0] + first[1]) / 2)?.sides ?? []);
      return prepareHumanArmJointTrajectory(
        body,
        stretches.map(([start, end]) => ({ start, end })),
        (t: number): IHumanArmJointTrajectoryInput =>
          input(t) ?? { posture: shown(t), sides, held: {}, weight: 1 },
      );
    },
  };
}
