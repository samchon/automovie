import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { SpinInstant } from "./SpinInstant";

/** The steps, carriage and head lead over the entered support. Each occurrence binds its own settle cut. */
export const prepareSpin: ReturnType<typeof AutoMovieMotionCompiler.human<Exclude<SpinInstant, "start" | "end">>> =
  prepareBuiltinMotion<Exclude<SpinInstant, "start" | "end">>((): typeof prepareSpin =>
    AutoMovieMotionCompiler.human<Exclude<SpinInstant, "start" | "end">>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "prepared", index: 2 },
        { type: "prepared", index: 3 },
      ],
      policy: {},
    }),
  );
