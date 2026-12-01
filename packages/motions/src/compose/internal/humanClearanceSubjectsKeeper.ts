import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import type { IHumanClearanceSubjectsLaid } from "./IHumanClearanceSubjectsLaid";
import { humanClearanceSubjectsLay } from "./humanClearanceSubjectsLay";

/*
 * An arm's kept subjects laid on its goals (`IAutoMovieMotionHumanReach.IArm`'s
 * `keep`): the goal read at a second gains the subjects' performer segments
 * in its `clear`, their other shapes in its `clearExternal` and the kept
 * clearance, so the planner holds the arm that far out of them. The
 * subjects are placed once per second, and every goal read then shares the
 * same sets, so the planner's grown sets (`humanLimbGoalClear`) are built
 * once per second, never per goal.
 * Parameter context: The occurrence's context.
 * Parameter keep: The kept subjects and clearance.
 * Returns: The goal at a second with the subjects laid on it.
 * Refuses as `framed`, when a goal is first read at a second.
 */
export function humanClearanceSubjectsKeeper(
  context: IAutoMovieMotionHumanActionContext,
  keep: IAutoMovieMotionHumanReach.IKeep,
): (goal: IAutoMovieHumanLimbGoal, seconds: number) => IAutoMovieHumanLimbGoal {
  const placed: Map<number, IHumanClearanceSubjectsLaid> = new Map();
  function at(seconds: number): IHumanClearanceSubjectsLaid {
    let laid: IHumanClearanceSubjectsLaid | undefined = placed.get(seconds);
    if (laid === undefined) {
      const film: number = context.start + seconds;
      const each: readonly IHumanClearanceSubjectsLaid[] = keep.subjects.map(
        (
          subject: IAutoMovieMotionHumanReach.IKeep["subjects"][number],
        ): IHumanClearanceSubjectsLaid => humanClearanceSubjectsLay(context, subject, film),
      );
      laid = {
        clear: each.flatMap(
          (one: IHumanClearanceSubjectsLaid): readonly IAutoMovieMotionHumanColliders.IPlaced[] =>
            one.clear,
        ),
        external: each.flatMap(
          (one: IHumanClearanceSubjectsLaid): readonly IAutoMovieMotionHumanColliders.IExternal[] =>
            one.external,
        ),
      };
      placed.set(seconds, laid);
    }
    return laid;
  }
  return (
    goal: IAutoMovieHumanLimbGoal,
    seconds: number,
  ): IAutoMovieHumanLimbGoal => {
    const laid: IHumanClearanceSubjectsLaid = at(seconds);
    return {
      ...goal,
      ...(laid.clear.length === 0
        ? {}
        : {
            clear:
              goal.clear === undefined
                ? laid.clear
                : [...goal.clear, ...laid.clear],
          }),
      ...(laid.external.length === 0
        ? {}
        : {
            clearExternal:
              goal.clearExternal === undefined
                ? laid.external
                : [...goal.clearExternal, ...laid.external],
          }),
      ...(keep.clearance === undefined
        ? {}
        : { clearance: Math.max(goal.clearance ?? 0, keep.clearance) }),
    };
  };
}
