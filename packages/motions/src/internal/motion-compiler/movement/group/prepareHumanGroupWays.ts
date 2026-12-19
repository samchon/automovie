import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanQueueAdvance,
  IAutoMovieMotionMovementGroup,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { findHumanPersonSlot } from "../../../action-placement/findHumanPersonSlot";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanPerformanceState } from "../../../performance-state/IHumanPerformanceState";
import { planAdvancingGroup } from "./planAdvancingGroup";
import { planAvoidingGroup } from "./planAvoidingGroup";
import { planReformingGroup } from "./planReformingGroup";

type Ways = IAutoMovieResult<
  ReadonlyMap<string, IAutoMovieMotionHumanFormationTrajectory>,
  IAutoMovieMotionError,
  null
>;

/**
 * Plan a group movement of a performance's people once, reading each member
 * from the performance: where they start, their body and their attributes.
 * The performance holds the plan (`IHumanPerformanceState.groupWays`), as a
 * Salsa database holds a query's memo for every reader of that query.
 *
 * @param self The performance.
 * @param group The group, the one object every member's frame names.
 * @returns Each member's way by subject, or the group's findings.
 */
export function prepareHumanGroupWays(
  self: IHumanPerformanceState,
  group: IAutoMovieMotionMovementGroup,
): Ways {
  const planned: Map<IAutoMovieMotionMovementGroup, Ways> = (self.groupWays ??=
    new Map());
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
    case "advancing": {
      const start: number | IAutoMovieMotionHumanQueueAdvance.IOn =
        group.spacing.start;
      if (typeof start === "number")
        return planAdvancingGroup({ ...group.spacing, start }, performer);
      const released: IAutoMovieResult<number, IAutoMovieMotionError, null> =
        readRelease(self, start);
      return released.success
        ? planAdvancingGroup({ ...group.spacing, start: released.value }, performer)
        : released;
    }
    case "avoiding":
      return planAvoidingGroup(group.spacing, performer);
    case "reforming":
      return planReformingGroup(group.spacing, performer);
    case "coupled":
    case "driven":
    case "steered":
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

/** The film second of a cue track's named instant, as the performance has it. */
function readRelease(
  self: IHumanPerformanceState,
  on: IAutoMovieMotionHumanQueueAdvance.IOn,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const track: readonly IAutoMovieScheduleCue[] | undefined = self.cues[on.of];
  if (track === undefined)
    return refuseHumanMotion({
      kind: "participant",
      axis: "group.spacing.start.of",
      value: on.of,
      feasible: { kind: "alternatives", values: Object.keys(self.cues) },
      reason: `the performance has no cue track named ${on.of}`,
      fix: "give the performance the releasing track in its cues, such as the compiled agenda's station releases",
    });
  const index: number = on.index ?? 0;
  const instants: readonly IAutoMovieScheduleCue[] = track.filter(
    (cue: IAutoMovieScheduleCue): boolean => cue.name === on.event,
  );
  const instant: IAutoMovieScheduleCue | undefined = instants[index];
  return instant === undefined
    ? refuseHumanMotion({
        kind: "parameter",
        axis: "group.spacing.start.index",
        value: index,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: instants.length - 1,
          unit: "occurrences",
        },
        reason: `the track ${on.of} has ${instants.length} ${on.event} instants`,
        fix: "name an occurrence the track has",
      })
    : { success: true, value: instant.time };
}
