import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The entered posture supports the carried object until it is drawn. */
export const prepareDrawCarry: ReturnType<typeof AutoMovieMotionCompiler.human<"draw", "drawn">> =
  prepareBuiltinMotion<"draw", "drawn">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"draw", "drawn">> =>
      AutoMovieMotionCompiler.human<"draw", "drawn">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [{ type: "prepared", index: 0 }],
        policy: { decisive: "drawn" },
      }),
  );
