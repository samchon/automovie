import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrace,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";
import { humanStrokeSideOf } from "../repeat-placement/humanStrokeSideOf";

/**
 * Stage a hoe's lowering, working pull and return above the bed.
 *
 * @see https://extension.umn.edu/gardening-minnesota/controlling-weeds-home-gardens
 */
export function prepareHumanHoeStroke(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IHoeBed>,
): IAutoMovieMotionHumanPrepared {
  const {
    hoe, blade, bed, raised, bite, pullEnd, lifted, lowerSeconds,
    pullSeconds, liftSeconds,
  }: AutoMovieMotionHumanTasks.IHoeBed = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "bite" | "pullEnd" | "lifted" | "end" | "lower"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lower", length: lowerSeconds, fixed: true, event: false },
      { name: "bite", length: pullSeconds, fixed: true },
      { name: "pullEnd", length: liftSeconds, fixed: true },
      { name: "lifted", length: 0, fixed: true },
    ],
  });
  const ratio: (time: number) => number = phases.linear("start", "end");
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: hoe,
    site: blade,
  };
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      // The hand that holds the hoe keeps it through the draw.
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: hoe,
        sides: [humanStrokeSideOf(context, effector)],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanTrace.along(context, {
        phases,
        start: "start",
        end: "end",
        frame: bed,
        effector,
        path: { type: "polyline", points: [raised, bite, pullEnd, lifted] },
        ratios: [
          0,
          ratio(phases.time("bite")),
          ratio(phases.time("pullEnd")),
          1,
        ],
      }),
    ],
    decisive: "bite",
  });
}
