import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { TipHatPhase } from "./TipHatPhase";

/** Lift a worn hat by its brim over the entered support and seat it again. */
export const TIP_HAT: ReturnType<
  typeof AutoMovieMotionCompiler.human<TipHatPhase, "strokeEnd">
> = prepareBuiltinMotion<TipHatPhase, "strokeEnd">(() =>
  AutoMovieMotionCompiler.human<TipHatPhase, "strokeEnd">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "gripOn", index: 0 }],
    policy: {
      family: "tipHat",
      decisive: "stroke",
      interrupts: {
        stand: [
          {
            window: { start: "relax", end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: 0.3,
          },
        ],
        walk: [
          {
            window: { start: "relax", end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: 0.3,
          },
        ],
      },
    },
  }),
);
