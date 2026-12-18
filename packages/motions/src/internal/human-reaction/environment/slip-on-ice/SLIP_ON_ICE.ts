import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";

/** Slide the bearing heel forward and recover the trunk over both feet. */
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
