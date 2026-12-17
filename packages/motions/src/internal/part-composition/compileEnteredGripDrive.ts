import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Prepare the entry posture and an independent hand-driven articulation on one clock. */
export function compileEnteredGripDrive<Phase extends string>(
  family: string,
  decisive: Phase,
): ReturnType<typeof AutoMovieMotionCompiler.human<Phase>> {
  return prepareBuiltinMotion<Phase>(() =>
    AutoMovieMotionCompiler.human<Phase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "gripDrive", index: 0 }],
      policy: { family, decisive },
    }),
  );
}
