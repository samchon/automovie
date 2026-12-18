import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { recoveredCuts } from "./recoveredCuts";

/** A held object moves within its hand, on the entered stance. */
export const REGRASP: ReturnType<typeof AutoMovieMotionCompiler.human<"regrasp", "regrasped">> =
  prepareBuiltinMotion<"regrasp", "regrasped">(() =>
    AutoMovieMotionCompiler.human<"regrasp", "regrasped">({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "regrasp",
              length: { type: "parameter", name: "duration" },
              fixed: true,
              event: false,
            },
          ],
          names: { end: "regrasped" },
        },
      },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyRegrip", index: 0 }],
      policy: {
        family: "regrasp",
        decisive: "regrasped",
        interrupts: recoveredCuts("regrasped"),
      },
    }),
  );
