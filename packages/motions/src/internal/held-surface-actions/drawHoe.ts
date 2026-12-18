import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanTrace } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";
import { carryHeld } from "../prop-custody/carryHeld";

/** Lower a held hoe's blade into the bed, pull it along and lift it clear. */
export function drawHoe(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IHoeBed>,
): ReturnType<typeof performLayered> {
  const p: AutoMovieMotionHumanTasks.IHoeBed = context.params;
  return performLayered<
    "start" | "lower" | "bite" | "pullEnd" | "lifted" | "end"
  >(context, {
    decisive: "bite",
    interrupts: defineHumanCuts({
      rows: [
        {
          target: "any",
          window: { start: "pullEnd", end: 1 },
          blend: "smooth",
        },
      ],
    }),
    timing: {
      phases: [
        { name: "lower", length: p.lowerSeconds, fixed: true, event: false },
        { name: "bite", length: p.pullSeconds, fixed: true },
        { name: "pullEnd", length: p.liftSeconds, fixed: true },
        { name: "lifted", length: 0, fixed: true },
      ],
    },
    limbs: [
      AutoMovieMotionHumanTrace.tool({
        effector: { type: "held", prop: p.hoe, site: p.blade },
        frame: p.bed,
        path: {
          type: "polyline",
          points: [p.raised, p.bite, p.pullEnd, p.lifted],
        },
        times: ["start", "bite", "pullEnd", "lifted"],
        start: "start",
        end: "lifted",
      }),
    ],
    effects: [carryHeld(p.hoe)],
  });
}
