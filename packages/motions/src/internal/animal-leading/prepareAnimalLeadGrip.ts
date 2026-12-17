import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Hold the lead from the entered posture. The grip reaches from that support
 * and is layered over it.
 */
export const prepareAnimalLeadGrip: ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "hold" | "letGo">> =
  prepareBuiltinMotion<"approach" | "hold" | "letGo">(() =>
    AutoMovieMotionCompiler.human<"approach" | "hold" | "letGo">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "gripOn", index: 0, over: [0] }],
      policy: { decisive: "grip", overlay: true },
    }),
  );
