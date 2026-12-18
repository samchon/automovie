import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { HOUSEHOLD_END_CUT } from "../household-placement/HOUSEHOLD_END_CUT";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { DishWashPhase } from "./DishWashPhase";

/** The sponge scrubs the dish out and back on the entered stance. */
export const DISH_WASH: ReturnType<typeof AutoMovieMotionCompiler.human<DishWashPhase>> =
  prepareBuiltinMotion<DishWashPhase>(() =>
    AutoMovieMotionCompiler.human<DishWashPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "approach",
              length: { type: "parameter", name: "approachSeconds" },
              fixed: true,
              event: false,
            },
            {
              name: "scrubStart",
              length: { type: "parameter", name: "outSeconds" },
              fixed: true,
            },
            {
              name: "scrubTurn",
              length: { type: "parameter", name: "backSeconds" },
              fixed: true,
            },
            {
              name: "scrubEnd",
              length: { type: "parameter", name: "liftSeconds" },
              fixed: true,
            },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyMove", index: 0 }],
      policy: { decisive: "scrubStart", interrupts: HOUSEHOLD_END_CUT },
    }),
  );
