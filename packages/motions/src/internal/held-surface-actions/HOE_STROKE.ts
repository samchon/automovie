import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HoeStrokePhase } from "./HoeStrokePhase";

/** The hand that holds the hoe keeps it through the draw. */
export const HOE_STROKE: ReturnType<typeof AutoMovieMotionCompiler.human<HoeStrokePhase>> =
  prepareBuiltinMotion<HoeStrokePhase>(() =>
    AutoMovieMotionCompiler.human<HoeStrokePhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        {
          type: "input",
          operation: "custodyCarry",
          index: 0,
          stopOnRefusal: true,
        },
        { type: "input", operation: "traceAlong", index: 1 },
      ],
      policy: {
        decisive: "bite",
        interrupts: {
          any: [
            {
              window: { start: "pullEnd", end: 1 },
              kind: "inertialize",
              entry: 0,
              blend: AutoMovieMotionHumanCut.blend("smooth"),
            },
          ],
        },
      },
    }),
  );
