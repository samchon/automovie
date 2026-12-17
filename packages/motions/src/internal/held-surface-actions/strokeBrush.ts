import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanTrace } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { performLayered } from "../layered-action/performLayered";
import { carryHeld } from "../prop-custody/carryHeld";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";

/** Draw a held brush's bristles along a surface at one pace. */
export function strokeBrush(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IPaintStroke>,
): ReturnType<typeof performLayered> {
  const p: AutoMovieMotionHumanTasks.IPaintStroke = context.params;
  return performLayered<"start" | "stroke" | "end">(context, {
    family: "paintStroke",
    decisive: "stroke",
    interrupts: prepareRepeatGripCut("paintStroke"),
    timing: { phases: [{ name: "stroke", length: p.seconds, fixed: true }] },
    limbs: [
      AutoMovieMotionHumanTrace.tool({
        effector: { type: "held", prop: p.brush, site: p.tip },
        frame: p.surface,
        path: p.path,
        start: "stroke",
        end: "end",
      }),
    ],
    effects: [carryHeld(p.brush)],
  });
}
