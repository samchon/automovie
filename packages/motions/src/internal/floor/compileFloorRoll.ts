import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Roll over the floor on the caller's clock, the roll alone as the base. */
export const compileFloorRoll: ReturnType<
  typeof AutoMovieMotionCompiler.human<"crouching" | "tucked" | "over" | "rolled" | "risen">
> = prepareBuiltinMotion<"crouching" | "tucked" | "over" | "rolled" | "risen">(
  (): ReturnType<typeof AutoMovieMotionCompiler.human<"crouching" | "tucked" | "over" | "rolled" | "risen">> =>
    AutoMovieMotionCompiler.human<"crouching" | "tucked" | "over" | "rolled" | "risen">(
      {
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "input", operation: "roll", index: 0 },
        parts: [],
        policy: {},
      },
    ),
);
