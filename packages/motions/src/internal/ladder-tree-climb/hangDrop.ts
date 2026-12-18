import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartFlightFall,
  IAutoMovieMotionHumanPartFlightLand,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { AutoMovieMotionHumanLadderTreeClimb } from "../../templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

type Phase = "hold" | "release" | "land";

/** Holds a hang, lets go and lands on both feet below it. */
export function hangDrop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLadderTreeClimb.IBranchDrop>,
): ReturnType<typeof prepare> {
  const fall: IAutoMovieMotionHumanPartFlightFall<"release" | "land"> =
    AutoMovieMotionHumanFlight.fall({ start: "release", end: "land" });
  const land: IAutoMovieMotionHumanPartFlightLand<"land" | "end"> =
    AutoMovieMotionHumanFlight.land({ time: "land", end: "end", feet: "both" });
  return prepare(context, {
    timing: {
      phases: [
        { name: "hold", length: context.params.holdSeconds, fixed: true, event: false },
        { name: "release", length: { type: "operation", operation: fall } },
        { name: "land", length: { type: "operation", operation: land } },
      ],
      names: { end: "arrive" },
    },
    operands: [fall, land],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<Phase, "arrive">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<Phase, "arrive">({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: { require: { base: "hanging" } } },
      parts: [
        { type: "input", operation: "flightFall", index: 0, over: [0] },
        { type: "input", operation: "flightLand", index: 1, over: [0, 1] },
      ],
      policy: { decisive: "release" },
    }));
