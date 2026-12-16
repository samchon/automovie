import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Both hands read the same layer or the original overlay. A drive follows both grip attempts. */
export function compilePairedGrips<Phase extends string>(
  mode: "layer" | "layerDrive" | "overlay",
): ReturnType<typeof AutoMovieMotionCompiler.human<Phase>> {
  return prepareBuiltinMotion<Phase>(() => AutoMovieMotionCompiler.human<Phase>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "prepared", index: 0 },
    parts: [
      { type: "input", operation: "gripOn", index: 0, ...(mode === "overlay" ? {} : { context: 0 }) },
      { type: "input", operation: "gripOn", index: 1, ...(mode === "overlay" ? {} : { context: 0 }) },
      ...(mode === "layerDrive" ? [{ type: "input", operation: "drive", index: 2 } as const] : []),
    ],
    policy: mode === "overlay" ? { overlay: true } : {},
  }));
}
