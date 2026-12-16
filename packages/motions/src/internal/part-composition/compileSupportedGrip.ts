import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";

/** The hand approach and the layered context both require the same admitted support. */
export function compileSupportedGrip<Phase extends string>(
  policy: IAutoMovieMotionHumanComposition<Phase>["policy"],
): (
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Phase | "start" | "end">,
  base: IAutoMovieMotionHumanPreparedPart,
  grip: Omit<IAutoMovieMotionHumanGrip.IOn<Phase | "start" | "end">, "phases" | "beneath">,
) => ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  type Instant = Phase | "start" | "end";
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<Phase>> =
    prepareBuiltinMotion<Phase>(() =>
      AutoMovieMotionCompiler.human<Phase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: [{ type: "input", operation: "gripOn", index: 0, over: [0] }],
        policy,
      }),
    );
  return (
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    base: IAutoMovieMotionHumanPreparedPart,
    grip: Omit<IAutoMovieMotionHumanGrip.IOn<Instant>, "phases" | "beneath">,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> => prepare(context, {
    clocks: [phases],
    parts: [base],
    operands: [{ type: "gripOn", props: { ...grip, beneath: base } }],
  });
}
