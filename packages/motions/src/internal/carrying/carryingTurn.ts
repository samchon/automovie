import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "../../authoring/index";
import type { AutoMovieMotionHumanCarrying } from "../../carrying/AutoMovieMotionHumanCarrying";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { INTERRUPTS } from "./INTERRUPTS";
import type { Instant } from "./Instant";

/**
 * Turn in place with a rigid prop held in both hands: the stepping turn of
 * `AutoMovieMotionHumanLocomotion.turnInPlace` over the authored seconds, the
 * prop kept where it rode on the body at entry, in the performer's root frame.
 */
export function carryingTurn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.ITurn>,
): IAutoMovieMotionHumanPrepared {
  const { prop, leftSite, rightSite, facing, seconds, hold }: AutoMovieMotionHumanCarrying.ITurn =
    context.params;
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  AutoMovieMotionHumanRefusal.Bound.above("seconds", seconds, 0, "s");
  const phases: IAutoMovieMotionHumanPhases<Instant> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "travel", length: seconds, fixed: true, event: false },
        {
          name: "arrive",
          length: AutoMovieMotionHumanRefusal.Bound.least("hold", hold ?? 0, 0, "s"),
          fixed: true,
        },
      ],
    },
  );
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanStep.locomote<Instant>(
    context,
    { phases, start: "travel", end: "arrive", mode: "walk", facing, turn: "step" },
  );
  const carried: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.share<Instant>(
    AutoMovieMotionHumanAuthoring.over(context, [base]),
    {
      phases,
      prop,
      frame: { type: "root" },
      holders: [
        { side: "left", site: leftSite },
        { side: "right", site: rightSite },
      ],
      path: [
        {
          time: "start",
          pose: AutoMovieMotionHumanFrame.prepareRelative(context, {
            target: { type: "root", entity: prop },
            in: { type: "root" },
          })(0),
        },
      ],
      recourse: [],
    },
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [carried],
    interrupts: INTERRUPTS,
  });
}
