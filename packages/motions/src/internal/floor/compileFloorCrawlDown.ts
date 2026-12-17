import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Lower onto hands and knees on the caller's clock, deciding once down. */
export const compileFloorCrawlDown: ReturnType<
  typeof AutoMovieMotionCompiler.human<"lower" | "palms" | "down">
> = prepareBuiltinMotion<"lower" | "palms" | "down">(
  (): ReturnType<typeof AutoMovieMotionCompiler.human<"lower" | "palms" | "down">> =>
    AutoMovieMotionCompiler.human<"lower" | "palms" | "down">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "crawlDown", index: 0 },
      parts: [],
      policy: { family: "crawlDown", decisive: "down" },
    }),
);
