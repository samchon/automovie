import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Repeats a push into the bed and a flight back onto it, then lands and stands. */
export function apparatusTrampolineBounce(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.ITrampolineBounce>,
): ReturnType<typeof prepare> {
  const { bed, stiffness, keep, push, apex, count }:
    AutoMovieMotionHumanApparatus.ITrampolineBounce = context.params;
  return prepare(context, {
    timing: {
      phases: [{
        name: "bounce",
        length: { type: "parameter", name: "seconds" },
        fixed: true,
        event: false,
      }],
      names: { end: "relax" },
    },
    operands: [
      AutoMovieMotionHumanFlight.bounce<"start" | "bounce" | "end" | "relax">({
        bed,
        stiffness,
        keep,
        push,
        apex,
        count,
        start: "start",
        end: "end",
      }),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"bounce", "relax">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"bounce", "relax">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "flightBounce", index: 0 },
      parts: [],
      policy: {
        family: "trampolineBounce",
        decisive: "relax",
        interrupts: defineHumanCuts({
          rows: [
            {
              target: "stand",
              window: "fromRelax",
              keep: ["stanceFoot"],
              blend: "smooth",
            },
            {
              target: "trampolineBounce",
              window: "fromRelax",
              keep: ["stanceFoot"],
              blend: "smooth",
            },
          ],
        }),
      },
    }));
