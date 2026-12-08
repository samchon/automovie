import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "../../authoring/index";
import type { AutoMovieMotionHumanCarrying } from "../../carrying/AutoMovieMotionHumanCarrying";
import { INTERRUPTS } from "./INTERRUPTS";
import type { Instant } from "./Instant";
import { WORLD } from "./WORLD";

/**
 * Walk with a box or serve a level tray already in both hands.
 */
export function carryingCarry(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.IParams>,
): IAutoMovieMotionHumanPrepared {
  const { type, prop, leftSite, rightSite, to, arrival, speed }: AutoMovieMotionHumanCarrying.IParams =
    context.params;
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const walk: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, {
      mode: "walk",
      path: [to],
      ...(speed === undefined ? {} : { speed }),
    });
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "travel", length: walk.end, fixed: true, event: false }],
      names: { end: "arrive" },
    });
  const base: IAutoMovieMotionHumanPreparedPart = walk.place({
    phases,
    start: "start",
    end: "end",
  });
  const carried: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.share<Instant>(
      AutoMovieMotionHumanAuthoring.over(context, [base]),
      {
        phases,
        prop,
        frame: WORLD,
        holders: [
          { side: "left", site: leftSite },
          { side: "right", site: rightSite },
        ],
        path: [
          {
            time: "start",
            pose: context.prop(prop).frame(context.entry.time),
          },
          { time: "end", pose: arrival },
        ],
        orientation: type === "tray" ? "upright" : "hand",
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
