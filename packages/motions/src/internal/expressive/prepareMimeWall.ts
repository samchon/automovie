import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** One flat palm reaches a bound wall, holds it and withdraws on its own cue. */
export const prepareMimeWall: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "wallTouched" | "wallReleased">
> = prepareBuiltinMotion<"approach" | "wallTouched" | "wallReleased">(() =>
  AutoMovieMotionCompiler.human<"approach" | "wallTouched" | "wallReleased">({
    type: "human",
    timing: {
      type: "sequence",
      props: {
        phases: [
          { name: "approach", length: 0, fixed: true, event: false },
          { name: "wallTouched", length: 0, fixed: true },
          { name: "wallReleased", length: 0, fixed: true },
        ],
      },
    },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "reachArm", index: 0 }],
    policy: { family: "mimeWall", decisive: "wallTouched" },
  }),
);
