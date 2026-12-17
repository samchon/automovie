import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * A lean over the entered standing stance, yielding the upper body. Each
 * occurrence binds the stance and lean operands and its cuts.
 */
export const prepareStandingShift: ReturnType<
  typeof AutoMovieMotionCompiler.human<"transfer" | "shifted" | "release", "returned">
> = prepareBuiltinMotion<"transfer" | "shifted" | "release", "returned">(() =>
  AutoMovieMotionCompiler.human<"transfer" | "shifted" | "release", "returned">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "input", operation: "standingEntry", index: 0 },
    parts: [{ type: "input", operation: "trunkLean", index: 1 }],
    policy: {
      // The planted legs carry the shift, leaving the arms, hands and head to
      // overlays.
      yields: [
        "head",
        "leftHand",
        "rightHand",
        "leftArm",
        "rightArm",
        "trunkTurn",
      ],
      decisive: "shifted",
    },
  }),
);
