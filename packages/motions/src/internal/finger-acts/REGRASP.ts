import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { recoveredCuts } from "./recoveredCuts";

/** Regrip the held object on the entered base and recover from the regrasped end. */
export const REGRASP: ReturnType<typeof AutoMovieMotionCompiler.human<"regrasp", "regrasped">> =
  prepareBuiltinMotion<"regrasp", "regrasped">(() =>
    AutoMovieMotionCompiler.human<"regrasp", "regrasped">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyRegrip", index: 0 }],
      policy: {
        family: "regrasp",
        decisive: "regrasped",
        interrupts: recoveredCuts("regrasped"),
      },
    }),
  );
