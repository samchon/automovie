import { HUMAN_ARM_COORDINATE_RATES } from "../../timing/HUMAN_ARM_COORDINATE_RATES";
import { HUMAN_ARM_DIMENSIONS } from "../../kinematics/HUMAN_ARM_DIMENSIONS";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmMotionBoundWaypoint } from "../IHumanArmMotionBoundWaypoint";
import { prepareHumanArmMotionBoundWaypoints } from "../prepareHumanArmMotionBoundWaypoints";
import { prepareHumanArmMotionBoundStates } from "../prepareHumanArmMotionBoundStates";
import { prepareHumanArmMotionCoverage } from "../prepareHumanArmMotionCoverage";
import type { IHumanArmMotionBoundState } from "../IHumanArmMotionBoundState";
import type { IHumanArmMotionBoundComparison } from "../IHumanArmMotionBoundComparison";
import type { IHumanArmMotionBoundRead } from "../IHumanArmMotionBoundRead";
import type { IHumanArmSeedSpace } from "../../IHumanArmSeedSpace";
import { splitHumanArmCoordinates } from "../../kinematics/splitHumanArmCoordinates";

import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import { prepareNearest } from "./prepareNearest";
import { connect as humanArmConnectConnect } from "../../solver/human-arm-connect/connect";
import type { Cover as HumanArmConnectCover } from "../../solver/human-arm-connect/Cover";

/**
 * Search in joint space and time. A state approaching a hold uses the
 * allowances at that frame, with task points enforced at the goal itself.
 * A motion's states are read with the margins their readings leave, and a
 * state the margin of a reading beside it covers is valid unread
 * (`prepareHumanArmMotionDisplacement`), so the search and its result are the ones every
 * state's reading gives. Where the sampler finds no path, TrajOpt's straight
 * line is its initial iterate (Schulman et al. 2014, IJRR 33:1251, section
 * VIII-A).
 */
export function preparePath(
  space: IHumanArmSeedSpace,
  scene: IHumanArmTrajectoryModelContext,
): (
  from: number[][],
  to: number[][],
  start: number,
  end: number,
  hold: boolean,
) => number[][] {
  const nearest: ReturnType<typeof prepareNearest> = prepareNearest(
    scene.times,
  );
  const waypoints: readonly IHumanArmMotionBoundWaypoint[] =
    prepareHumanArmMotionBoundWaypoints(scene);
  const { read, compared } = prepareHumanArmMotionBoundStates(
    scene,
    waypoints,
  );
  const covers: ReturnType<typeof prepareHumanArmMotionCoverage> =
    prepareHumanArmMotionCoverage(scene);
  return (
    from: number[][],
    to: number[][],
    start: number,
    end: number,
    hold: boolean,
  ): number[][] => {
    const dims: number = from.length * HUMAN_ARM_DIMENSIONS;
    const origin: number[] = [...from.flat(), 0];
    const goal: number[] = [...to.flat(), 1];
    function configuration(q: readonly number[]): IHumanArmMotionBoundState {
      return {
        k: nearest(start + q[dims]! * (end - start)),
        q: splitHumanArmCoordinates(q.slice(0, dims)),
        tasks: hold && q[dims]! >= 1,
      };
    }
    return (
      humanArmConnectConnect<IHumanArmMotionBoundComparison>({
        start: origin,
        goal,
        low: space.low,
        high: space.high,
        discs: space.discs,
        valid: (q: readonly number[]): boolean => {
          const state: IHumanArmMotionBoundState = configuration(q);
          const { approach, hold: held }: IHumanArmMotionBoundWaypoint =
            waypoints[state.k]!;
          return (
            (state.tasks ? held : approach)(state.q).value <=
            HUMAN_ARM_TRAJECTORY_TOLERANCE
          );
        },
        // A motion's state is compared with the readings on both sides of it:
        // its chains are read once for both.
        reading: {
          cover: (
            q: readonly number[],
          ): HumanArmConnectCover<IHumanArmMotionBoundComparison> | null => {
            const known: IHumanArmMotionBoundRead | null = read(
              configuration(q),
            );
            return known === null ? null : covers(known);
          },
          state: (q: readonly number[]): IHumanArmMotionBoundComparison =>
            compared(configuration(q)),
        },
        scale: Math.abs(end - start),
        velocities: from.flatMap(
          (): readonly number[] => HUMAN_ARM_COORDINATE_RATES,
        ),
      }) ?? [origin, goal]
    );
  };
}
