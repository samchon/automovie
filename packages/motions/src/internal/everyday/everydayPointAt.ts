import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Point at a target and return the arm to entry.
 */
export function everydayPointAt(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.IPointAt>,
): IAutoMovieMotionHumanPrepared {
  const { side, target, approach, recovery }: AutoMovieMotionHumanEveryday.IPointAt = context.params;
  AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "point" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "approach",
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "approach",
          approach,
          0,
          "s",
        ),
        fixed: true,
        event: false,
      },
      {
        name: "point",
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "recovery",
          recovery,
          0,
          "s",
        ),
        fixed: true,
        event: false,
      },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.point(context, {
        phases,
        side,
        target,
        times: { point: "point", relax: "end" },
      }),
    ],
    decisive: "point",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: { start: "relax", end: 1 } }],
    }),
  });
}
