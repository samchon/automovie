import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { RaiseInstant } from "./RaiseInstant";

/** The entered support under the arm reach measured before the clock. */
export const RAISE_PLAN: ReturnType<typeof AutoMovieMotionCompiler.human<Exclude<RaiseInstant, "start" | "end">>> =
  prepareBuiltinMotion<Exclude<RaiseInstant, "start" | "end">>(() =>
    AutoMovieMotionCompiler.human<Exclude<RaiseInstant, "start" | "end">>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "prepared", index: 0 }],
      policy: { family: "selfAction", decisive: "strokeStart", overlay: true },
    }),
  );
