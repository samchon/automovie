import { HUMAN_ARM_CHART_SCALE } from "./kinematics/HUMAN_ARM_CHART_SCALE";
import { HUMAN_ARM_DIMENSIONS } from "./kinematics/HUMAN_ARM_DIMENSIONS";
import type { IHumanArmSeedSpace } from "./IHumanArmSeedSpace";
import type { IContext as IHumanArmTrajectoryModelContext } from "./human-arm-trajectory-model/IContext";
import type { IDisc as IHumanArmConnectDisc } from "./solver/human-arm-connect/IDisc";

/**
 * The arms' coordinate space of a seed (`HumanArmSeed`): OMPL's bounds of each
 * coordinate the sampling planner draws within, the arms' coordinates split
 * from a concatenation, and a path read at a share of its time coordinate.
 *
 * The arms' coordinates within the space's own bounds, which OMPL's sampler
 * draws uniformly within (`StateSampler::sampleUniform`): the shoulder
 * chart's two within its disc of radius R (`discs`, the box [-R, R] about it
 * its bounding box only); every other free coordinate over its range; every
 * fixed coordinate at its rest value.
 */
export function readHumanArmSeedSpace(
  c: Pick<
    IHumanArmTrajectoryModelContext,
    "rest" | "back" | "free" | "bounds"
  >,
): IHumanArmSeedSpace {
  const radii: number[] = c.rest.map((rest: number[], a: number): number =>
    Math.max(
      HUMAN_ARM_CHART_SCALE,
      Math.hypot(rest[0]!, rest[1]!),
      Math.hypot(c.back[a]![0]!, c.back[a]![1]!),
    ),
  );
  const spans: (readonly [number, number])[][] = c.rest.map(
    (rest: number[], a: number): (readonly [number, number])[] => {
      // A fixed coordinate stays at its rest value.
      const span: (readonly [number, number])[] = rest.map(
        (v: number): readonly [number, number] => [v, v],
      );
      for (const d of c.free[a]!) {
        // A coordinate's hard range, as the context holds it.
        const bound: IHumanArmTrajectoryModelContext["bounds"][number][number] =
          c.bounds[a]![d] ?? null;
        if (d < 2) span[d] = [-radii[a]!, radii[a]!];
        else if (bound !== null) span[d] = [bound[0], bound[1]];
      }
      return span;
    },
  );
  return {
    low: spans.flatMap((span): number[] => span.map(([low]): number => low)),
    high: spans.flatMap((span): number[] => span.map(([, high]): number => high)),
    discs: radii.flatMap((radius: number, a: number): IHumanArmConnectDisc[] =>
      c.free[a]!.some((d): boolean => d === 0) &&
      c.free[a]!.some((d): boolean => d === 1)
        ? [
            {
              x: a * HUMAN_ARM_DIMENSIONS,
              y: a * HUMAN_ARM_DIMENSIONS + 1,
              radius,
            },
          ]
        : [],
    ),
  };
}
