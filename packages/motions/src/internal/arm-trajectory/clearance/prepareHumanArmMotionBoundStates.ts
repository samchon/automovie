import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { prepareResolveHumanArmChain } from "../../arm-placement/prepareResolveHumanArmChain";
import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IHumanArmExcess } from "../solver/IHumanArmExcess";
import type { IHumanArmViolation } from "../solver/IHumanArmViolation";
import { createHumanArmExcess } from "../solver/createHumanArmExcess";
import { prepareHumanArmCoordinateExcess } from "../solver/prepareHumanArmCoordinateExcess";
import type { IHumanArmMotionBoundChain } from "./IHumanArmMotionBoundChain";
import type { IHumanArmMotionBoundComparison } from "./IHumanArmMotionBoundComparison";
import type { IHumanArmMotionBoundRead } from "./IHumanArmMotionBoundRead";
import type { IHumanArmMotionBoundState } from "./IHumanArmMotionBoundState";
import type { IHumanArmMotionBoundWaypoint } from "./IHumanArmMotionBoundWaypoint";
import { readHumanArmMotionBoundMargins } from "./readHumanArmMotionBoundMargins";

/**
 * Read a configuration's validity as `prepareHumanArmTrajectoryInvalid` does,
 * with the margin the reading leaves.
 * Parameter c: The context.
 * Parameter waypoints: Its waypoints' validities (`prepareWaypoints`).
 * Returns: The reader at a configuration: null where it is invalid; its
 * reading otherwise.
 */
export function prepareHumanArmMotionBoundStates(
  c: IHumanArmTrajectoryModelContext,
  waypoints: readonly IHumanArmMotionBoundWaypoint[],
): {
  read: (state: IHumanArmMotionBoundState) => IHumanArmMotionBoundRead | null;
  compared: (
    state: IHumanArmMotionBoundState,
  ) => IHumanArmMotionBoundComparison;
} {
  const resolveChains: ReturnType<typeof prepareChains> = prepareChains(c);
  const coordinates: readonly ReturnType<
    typeof prepareHumanArmCoordinateExcess
  >[] = c.setups.map(
    (
      _: IAutoMovieMotionHumanArmGeometry.ISetup,
      a: number,
    ): ReturnType<typeof prepareHumanArmCoordinateExcess> =>
      prepareHumanArmCoordinateExcess(c, a),
  );
  return {
    read: (
      state: IHumanArmMotionBoundState,
    ): IHumanArmMotionBoundRead | null => {
      const excess: IHumanArmExcess = createHumanArmExcess();
      const { approach, hold }: IHumanArmMotionBoundWaypoint = waypoints[state.k]!;
      const { chains } = (state.tasks ? hold : approach)(
        state.q,
        excess,
        true,
      );
      if (chains === undefined) return null;
      return { k: state.k, chains, margins: readHumanArmMotionBoundMargins(excess) };
    },
    compared: (
      state: IHumanArmMotionBoundState,
    ): IHumanArmMotionBoundComparison => ({
      ...state,
      chains: resolveChains(state),
      ranged: state.q.every((v: readonly number[], a: number): boolean =>
        coordinates[a]!(v).every(
          (term: IHumanArmViolation): boolean =>
            term.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE,
        ),
      ),
    }),
  };
}

/**
 * A configuration's chains.
 */
function prepareChains(
  c: IHumanArmTrajectoryModelContext,
): (state: IHumanArmMotionBoundState) => IHumanArmMotionBoundChain[] {
  const resolves = c.setups.map((setup, a: number) =>
    c.frames[a]!.map(prepareResolveHumanArmChain(setup)),
  );
  return (state: IHumanArmMotionBoundState): IHumanArmMotionBoundChain[] =>
    state.q.map((v: readonly number[], a: number): IHumanArmMotionBoundChain =>
      resolves[a]![state.k]!(v),
    );
}
