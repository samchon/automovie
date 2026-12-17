import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import type { PaintStrokePhase } from "./PaintStrokePhase";

/** The hand that holds the brush keeps it through the stroke. */
export const PAINT_STROKE: ReturnType<typeof AutoMovieMotionCompiler.human<PaintStrokePhase>> =
  prepareBuiltinMotion<PaintStrokePhase>(() =>
    AutoMovieMotionCompiler.human<PaintStrokePhase>({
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
        decisive: "stroke",
        family: "paintStroke",
        interrupts: prepareRepeatGripCut("paintStroke"),
      },
    }),
  );
