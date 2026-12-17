import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { SeparatingZipPhase } from "./SeparatingZipPhase";

/** Zip both strokes on the entered base and name the requested stop decisive. */
export function compileSeparatingZip(
  decisive: "zipClosed" | "pinRemoved",
): ReturnType<typeof AutoMovieMotionCompiler.human<SeparatingZipPhase, "relax">> {
  return AutoMovieMotionCompiler.human<SeparatingZipPhase, "relax">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "handSeparatingZip", index: 0 }],
    policy: {
      family: "fasten",
      interrupts: {
        any: [
          { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
      decisive,
    },
  });
}
