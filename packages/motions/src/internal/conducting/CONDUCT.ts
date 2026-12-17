import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Keep the baton in the hand while its tip beats the figure. */
export const CONDUCT: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", index: 0 }],
      policy: {
        family: "conduct",
        decisive: "strokeStart",
        interrupts: defineHumanCuts({
          rows: [
            {
              target: "any",
              window: { start: "strokeEnd", end: 1 },
              blend: "deliberate",
              keep: ["grip"],
            },
          ],
        }),
      },
    }),
  );
