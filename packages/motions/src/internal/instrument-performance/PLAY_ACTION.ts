import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PlayPhase } from "./PlayPhase";

/** Bind the ordered voice, support and pedal outcomes to one entry and cut law. */
export const PLAY_ACTION: ReturnType<typeof AutoMovieMotionCompiler.human<PlayPhase>> =
  prepareBuiltinMotion<PlayPhase>(() =>
    AutoMovieMotionCompiler.human<PlayPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [],
      tail: { type: "prepared", index: 0 },
      policy: {
        decisive: "note1",
        interrupts: {
          any: [
            {
              window: { start: "recover", end: 1 },
              kind: "inertialize",
              entry: 0,
              blend: AutoMovieMotionHumanCut.blend("smooth"),
            },
          ],
        },
      },
    }),
  );
