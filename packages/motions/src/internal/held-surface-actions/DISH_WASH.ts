import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { DishWashPhase } from "./DishWashPhase";

/** The sponge scrubs over the dish on the entered stance. */
export const DISH_WASH: ReturnType<typeof AutoMovieMotionCompiler.human<DishWashPhase>> =
  prepareBuiltinMotion<DishWashPhase>(() =>
    AutoMovieMotionCompiler.human<DishWashPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyMove", index: 0 }],
      policy: { decisive: "scrubStart" },
    }),
  );
