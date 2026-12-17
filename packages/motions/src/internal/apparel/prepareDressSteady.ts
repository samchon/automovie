import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { DRESS_INTERRUPTS } from "./DRESS_INTERRUPTS";

/**
 * Wear the item from the entered posture while the other hand steadies it on
 * the head. Operands are the placement, then the steadying arm.
 */
export const prepareDressSteady: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyPlace", index: 0 },
        { type: "input", operation: "reachArm", index: 1 },
      ],
      policy: {
        family: "dress",
        overlay: true,
        decisive: "stroke",
        interrupts: DRESS_INTERRUPTS,
      },
    }),
  );
