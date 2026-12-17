import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { DRESS_INTERRUPTS } from "./DRESS_INTERRUPTS";

/**
 * Wear the item from the entered posture while the other hand grips the
 * opposite wall. Operands are the placement, then the grip.
 */
export const prepareDressGrip: ReturnType<typeof AutoMovieMotionCompiler.human<string, "ready">> =
  prepareBuiltinMotion<string, "ready">(() =>
    AutoMovieMotionCompiler.human<string, "ready">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyPlace", index: 0 },
        { type: "input", operation: "gripOn", index: 1 },
      ],
      policy: {
        family: "dress",
        overlay: true,
        decisive: "stroke",
        interrupts: DRESS_INTERRUPTS,
      },
    }),
  );
