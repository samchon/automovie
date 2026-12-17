import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Turn on the admitted support with both bare hands shaped over it. Index by
 * whether the hands open at release. Operands are the support, then each
 * side's fist and optional open hand in side order.
 */
export const compileHammerBareTurn: readonly ReturnType<typeof AutoMovieMotionCompiler.human<string>>[] =
  [false, true].map((release: boolean) =>
    prepareBuiltinMotion<string>(() =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "input", operation: "support", index: 0 },
        parts: Array.from(
          { length: release ? 4 : 2 },
          (_: unknown, i: number) => ({
            type: "input" as const,
            operation: "handShape" as const,
            index: i + 1,
            over: [0],
          }),
        ),
        policy: { family: "hammerTurn" },
      }),
    ),
  );
