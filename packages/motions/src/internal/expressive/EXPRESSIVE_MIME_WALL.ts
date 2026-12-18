import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { recoveryCuts } from "./recoveryCuts";

/** Hold one palm on a wall that is not there, over the entered support. */
export const EXPRESSIVE_MIME_WALL: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "approach" | "wallTouched" | "wallReleased"
  >
> = prepareBuiltinMotion<"approach" | "wallTouched" | "wallReleased">(() =>
  AutoMovieMotionCompiler.human<"approach" | "wallTouched" | "wallReleased">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "reachArm", index: 0 }],
    policy: {
      family: "mimeWall",
      decisive: "wallTouched",
      interrupts: recoveryCuts("wallReleased"),
    },
  }),
);
