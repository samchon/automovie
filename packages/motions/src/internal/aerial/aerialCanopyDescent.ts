import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartFlightFall,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { AutoMovieMotionHumanAerial } from "../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Falls free from an airborne entry, then under the opened canopy. */
export function aerialCanopyDescent(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanAerial.ICanopyDescent>,
): ReturnType<typeof prepare> {
  const fall: IAutoMovieMotionHumanPartFlightFall<AutoMovieMotionHumanAerial.CanopyInstant> =
    AutoMovieMotionHumanFlight.fall({
      ...context.params,
      start: "start",
      open: "deploy",
      end: "end",
    });
  return prepare(context, {
    timing: {
      phases: [
        { name: "fall", length: { type: "operation", operation: fall, end: "opened" } },
        {
          name: "deploy",
          length: { type: "operation", operation: fall, start: "opened", end: "inflated" },
        },
        {
          name: "full",
          length: { type: "operation", operation: fall, start: "inflated", end: "touchdown" },
        },
      ],
    },
    operands: [{ type: "enteredBase", base: "airborne" }, fall],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"fall" | "deploy" | "full">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"fall" | "deploy" | "full">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "enteredBase", index: 0 },
      parts: [{ type: "input", operation: "flightFall", index: 1, over: [0] }],
      policy: { decisive: "touchdown" },
    }));
