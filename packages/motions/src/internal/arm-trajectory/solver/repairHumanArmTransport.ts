import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext } from "../human-arm-trajectory-model/IContext";
import { windowHumanArmTrajectoryContext } from "../kinematics/windowHumanArmTrajectoryContext";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import { prepareOptimise } from "../timing/human-arm-optimiser/prepareOptimise";
import { prepareReadHumanArmKnots } from "../timing/prepareReadHumanArmKnots";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";

/**
 * Repair a free transport by moving its middle pose, velocity and acceleration.
 * MoveIt 2 (5399d299, cartesian_interpolator.cpp, validateAndImproveInterval)
 * inserts a midpoint for a failed interval. Here the two resulting quintics
 * use the trajectory model's own constrained knot solve. Both joins inherit
 * their rates from the incoming path. The dense solve remains available when
 * the midpoint cannot clear the obstruction.
 *
 * @param local A free interval with fixed endpoints.
 * @param seed Its laid arm coordinates on the original grid.
 * @param rates The incoming curve derivatives on the full clock.
 * @param from Index of the interval start on that clock.
 * @returns Coordinates on that grid if all constraints hold.
 */
export function repairHumanArmTransport(
  local: IContext,
  seed: number[][][],
  rates: IHumanArmTrajectoryKnotRates,
  from: number,
): number[][][] | undefined {
  const indices: number[] = [0, Math.floor((local.n - 1) / 2), local.n - 1];
  const knots: IContext | undefined = windowHumanArmTrajectoryContext(
    local,
    indices,
    false,
    true,
  );
  if (knots === undefined) return undefined;
  function select(values: number[][][], offset: number): number[][][] {
    return values.map((arm: number[][]): number[][] =>
      indices.map((k: number): number[] => arm[offset + k]!),
    );
  }
  const solve: ReturnType<typeof prepareOptimise> = prepareOptimise(
    knots,
    local,
  );
  const answer: ReturnType<typeof solve> = solve(select(seed, 0), undefined, {
    velocities: select(rates.velocities, from),
    accelerations: select(rates.accelerations, from),
  });
  if (answer.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE)
    return undefined;
  // Knot clearance alone does not certify a moving obstacle between knots.
  const played: number[][][] = prepareReadHumanArmKnots(knots.times, local.times)(
    answer.x,
    answer.rates,
  );
  return prepareHumanArmTrajectoryEvaluate(
    local,
    undefined,
    HUMAN_ARM_TRAJECTORY_TOLERANCE,
  )(played).worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE
    ? played
    : undefined;
}
