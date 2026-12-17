import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/**
 * Strike the implement's arm over the entered stance through release. The
 * bound tail, the projectile's launch with the retained grip, follows it.
 * The operand is the arm.
 */
export const prepareImplementRelease: ReturnType<typeof AutoMovieMotionCompiler.human<"deliver" | "release">> =
  prepareBuiltinMotion<"deliver" | "release">(() =>
    AutoMovieMotionCompiler.human<"deliver" | "release">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "reachStrike", index: 0, over: [0] }],
      tail: { type: "prepared", index: 0 },
      policy: { decisive: "release" },
    }),
  );
