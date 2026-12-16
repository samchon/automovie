import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { DRESS_INTERRUPTS } from "./DRESS_INTERRUPTS";

/**
 * Wear the item from the prepared entry while the other hand grips the
 * opposite wall. The entry precedes the placement, as both were read.
 */
export const prepareDressGrip: ReturnType<typeof AutoMovieMotionCompiler.human<string, "ready">> =
  prepareBuiltinMotion<string, "ready">(() =>
    AutoMovieMotionCompiler.human<string, "ready">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "input", operation: "gripOn", index: 0 },
      ],
      policy: { family: "dress", overlay: true, decisive: "stroke", interrupts: DRESS_INTERRUPTS },
    }),
  );
