import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionMovementGroup,
  IAutoMovieResult,
} from "@automovie/interface";

import { findHumanPersonSlot } from "../../../action-placement/findHumanPersonSlot";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanPerformanceState } from "../../../performance-state/IHumanPerformanceState";
import { planAdvancingGroup } from "./planAdvancingGroup";

type Ways = IAutoMovieResult<
  ReadonlyMap<string, IAutoMovieMotionHumanFormationTrajectory>,
  IAutoMovieMotionError,
  null
>;

/** Each performance's planned groups, by the group object its members share. */
const PLANNED: WeakMap<
  IHumanPerformanceState,
  Map<IAutoMovieMotionMovementGroup, Ways>
> = new WeakMap();

/**
 * Plan a group movement of a performance's people once, reading each member
 * from the performance: where they start, their body and their attributes.
 *
 * @param self The performance.
 * @param group The group, the one object every member's frame names.
 * @returns Each member's way by subject, or the group's findings.
 */
export function prepareHumanGroupWays(
  self: IHumanPerformanceState,
  group: IAutoMovieMotionMovementGroup,
): Ways {
  let planned: Map<IAutoMovieMotionMovementGroup, Ways> | undefined =
    PLANNED.get(self);
  if (planned === undefined) PLANNED.set(self, (planned = new Map()));
  let ways: Ways | undefined = planned.get(group);
  if (ways === undefined) {
    ways = plan(self, group);
    planned.set(group, ways);
  }
  return ways;
}

function plan(
  self: IHumanPerformanceState,
  group: IAutoMovieMotionMovementGroup,
): Ways {
  const performer = (
    subject: string,
  ): IAutoMovieMotionHumanPerformer | undefined => {
    const slot: number = findHumanPersonSlot(self, subject);
    return slot === -1 ? undefined : self.people[slot]!.performer;
  };
  switch (group.spacing.type) {
    case "advancing":
      return planAdvancingGroup(group.spacing, performer);
    default:
      return refuseHumanMotion({
        kind: "parameter",
        axis: "group.spacing.type",
        value: group.spacing.type,
        reason: `the compiler has no service for a ${group.spacing.type} group of performers yet`,
        fix: "give the members a fixed, path, trajectory or guide formation frame",
      });
  }
}
