import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Carry the bow, reach the string, then stroke over the reached arm. */
export const BOW_VIOLIN: ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "ready" | "contact" | "lift">> =
  prepareBuiltinMotion<"approach" | "ready" | "contact" | "lift">(() =>
    AutoMovieMotionCompiler.human<"approach" | "ready" | "contact" | "lift">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        {
          type: "input",
          operation: "custodyCarry",
          index: 0,
          stopOnRefusal: true,
        },
        { type: "input", operation: "reachArm", index: 1, stopOnRefusal: true },
        { type: "input", operation: "traceAlong", index: 2, over: [0, 2] },
      ],
      policy: { family: "bowViolin", decisive: "contact", overlay: true },
    }),
  );
