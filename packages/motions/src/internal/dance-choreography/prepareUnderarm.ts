import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { UnderarmInstant } from "./UnderarmInstant";

/** The steps, bound stroke, carriage and head lead. Each occurrence binds its own cut after the retraction starts. */
export const prepareUnderarm: ReturnType<typeof AutoMovieMotionCompiler.human<Exclude<UnderarmInstant, "start" | "end">>> =
  prepareBuiltinMotion<Exclude<UnderarmInstant, "start" | "end">>((): typeof prepareUnderarm =>
    AutoMovieMotionCompiler.human<Exclude<UnderarmInstant, "start" | "end">>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "prepared", index: 2 },
        { type: "prepared", index: 3 },
        { type: "prepared", index: 4 },
      ],
      policy: {},
    }),
  );
