import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { SelfInstant } from "./SelfInstant";

/** The entered support under the live orbit, on the roll's own manner-scaled clock. */
export const ROLL_PLAN: ReturnType<typeof AutoMovieMotionCompiler.human<Exclude<SelfInstant, "start" | "end">>> =
  prepareBuiltinMotion<Exclude<SelfInstant, "start" | "end">>(() =>
    AutoMovieMotionCompiler.human<Exclude<SelfInstant, "start" | "end">>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "of", index: 0 }],
      policy: { family: "selfAction", decisive: "strokeStart", overlay: true },
    }),
  );
