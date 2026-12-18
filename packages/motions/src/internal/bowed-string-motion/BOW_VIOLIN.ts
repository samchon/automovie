import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HumanBowPhase } from "./HumanBowPhase";

/** Keep the bow in the right hand while its hair crosses the string. */
export const BOW_VIOLIN: ReturnType<typeof AutoMovieMotionCompiler.human<HumanBowPhase>> =
  prepareBuiltinMotion<HumanBowPhase>(() =>
    AutoMovieMotionCompiler.human<HumanBowPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [
        {
          type: "input",
          operation: "custodyCarry",
          index: 0,
          stopOnRefusal: true,
        },
        { type: "input", operation: "drawAcross", index: 1 },
      ],
      policy: { family: "bowViolin", decisive: "contact", overlay: true },
    }),
  );
