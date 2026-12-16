import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { DRESS_INTERRUPTS } from "./DRESS_INTERRUPTS";

/** Wear the item from the prepared entry while the other hand steadies it on the head. */
export const prepareDressSteady: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "prepared", index: 2 },
      ],
      policy: { family: "dress", overlay: true, decisive: "stroke", interrupts: DRESS_INTERRUPTS },
    }),
  );
