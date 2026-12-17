import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { SeparatingZipPhase } from "./SeparatingZipPhase";

/** Work the pin and the pull on the entered base and blend out from the relax. */
export const SEPARATING_ZIP: ReturnType<
  typeof AutoMovieMotionCompiler.human<SeparatingZipPhase, "relax">
> = prepareBuiltinMotion<SeparatingZipPhase, "relax">(() =>
  AutoMovieMotionCompiler.human<SeparatingZipPhase, "relax">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "handSeparatingZip", index: 0 }],
    policy: {
      family: "fasten",
      interrupts: {
        any: [
          { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
    },
  }),
);
