import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { PourPhase } from "./PourPhase";

/** A held vessel tips about its lip above a receiver and comes back upright. */
export const POUR: ReturnType<typeof AutoMovieMotionCompiler.human<PourPhase>> =
  prepareBuiltinMotion<PourPhase>(() =>
    AutoMovieMotionCompiler.human<PourPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "reachArm", index: 0 },
        { type: "input", operation: "custodyCarry", index: 1 },
      ],
      policy: { decisive: "flowStart" },
    }),
  );
