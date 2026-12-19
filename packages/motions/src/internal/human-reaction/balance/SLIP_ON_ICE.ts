import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/**
 * One heel loses traction on level ground: the trunk leans back while the heel
 * slides, over the entered standing base, decided at `slipped`.
 */
export const SLIP_ON_ICE: ReturnType<
  typeof AutoMovieMotionCompiler.human<"slipped" | "caught", "recovered">
> = prepareBuiltinMotion<"slipped" | "caught", "recovered">(() =>
  AutoMovieMotionCompiler.human<"slipped" | "caught", "recovered">({
    type: "human",
    timing: { type: "input" },
    base: { type: "enteredStanding", props: {} },
    parts: [
      { type: "input", operation: "trunkLean", index: 0 },
      { type: "input", operation: "footSlide", index: 1 },
    ],
    policy: { decisive: "slipped" },
  }),
);
