import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { CLUTCH_REACH } from "./CLUTCH_REACH";
import { CLUTCH_RETURN } from "./CLUTCH_RETURN";
import type { IPain } from "./pain-clutch/IPain";
import type { PainInstant } from "./pain-clutch/PainInstant";

export function compilePainClutch(
  row: IPain,
  operation: "handBack" | "gripOn",
): ReturnType<typeof AutoMovieMotionCompiler.human<Exclude<PainInstant, "start" | "end">>> {
  return prepareBuiltinMotion<Exclude<PainInstant, "start" | "end">>(() =>
    AutoMovieMotionCompiler.human<Exclude<PainInstant, "start" | "end">>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            { name: "prepare", length: CLUTCH_REACH, fixed: true, event: false },
            { name: "clutch", length: 0.75, fixed: true, event: false },
            { name: "unwind", length: CLUTCH_RETURN, fixed: true, event: false },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [
        {
          type: "add",
          props: {
            start: "start",
            end: "end",
            rise: CLUTCH_REACH,
            fall: CLUTCH_RETURN,
            angles: row.angles,
          },
        },
        { type: "input", operation, index: 0, over: [0, 1] },
      ],
      policy: { family: "painClutch", decisive: "grip" },
    }),
  );
}
