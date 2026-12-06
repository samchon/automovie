import type {
  IAutoMovieMotionHumanPlacedAction,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  findHumanAnchor,
} from "../action-placement";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * An action's reader of the anchored actions placed before it
 * (`HumanPerformancePlace.place`). An anchored action a later part of an open
 * group holds is placed first (`IAutoMovieScheduleContext.demandAnchor`), as a
 * read of a person is.
 * Parameter self: The performance's state.
 * Parameter named: The parameter through which the reading action named an id.
 * Returns: The reader of an anchored action.
 * When a read anchor is not placed earlier in the
 * composition.
 */
export function HumanPerformancePlaceAction(
  self: IHumanPerformanceState,
  named: (id: string, otherwise: string) => string,
): (anchor: string) => IAutoMovieMotionHumanPlacedAction {
  return (anchor: string): IAutoMovieMotionHumanPlacedAction => {
    let placed = findHumanAnchor(self, anchor);
    if (placed === undefined && self.demandAnchor?.(anchor) === "placed")
      placed = findHumanAnchor(self, anchor);
    if (placed === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: named(anchor, "anchor"),
        value: anchor,
        feasible: {
          kind: "alternatives",
          values: self.anchors.map(({ id }): string => id),
        },
        reason: `the action anchored ${anchor} is not placed earlier in the composition`,
        fix: `give the answered action the anchor ${anchor} and compose it before self one`,
      });
    return {
      subject: placed.subject,
      name: placed.name,
      family: placed.motion.family ?? placed.name,
      params: placed.params,
      motion: placed.motion,
      offset: placed.offset,
      entryTime: placed.entryTime,
      end: placed.end,
    };
  };
}
