import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { HOUSEHOLD_END_CUT } from "./HOUSEHOLD_END_CUT";
import type { LaundryLoadPhase } from "./LaundryLoadPhase";

/** A held bundle is set down and let go on the entered stance. */
export const LAUNDRY_LOAD: ReturnType<typeof AutoMovieMotionCompiler.human<LaundryLoadPhase>> =
  prepareBuiltinMotion<LaundryLoadPhase>(() =>
    AutoMovieMotionCompiler.human<LaundryLoadPhase>({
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
              name: "loaded",
              length: { type: "parameter", name: "dwellSeconds" },
              fixed: true,
            },
            {
              name: "released",
              length: { type: "parameter", name: "retractSeconds" },
              fixed: true,
            },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
      policy: { decisive: "loaded", interrupts: HOUSEHOLD_END_CUT },
    }),
  );
