import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/**
 * Key the throwing arm over the original context, launch the dart from that
 * arm over the entered stance, then open the hand over the original context.
 * A refused arm or launch ends the delivery with its prefix. Operands are the
 * arm keys, the launch and the fingers.
 */
export const prepareDartRelease: ReturnType<typeof AutoMovieMotionCompiler.human<"prepare" | "ready" | "release" | "relax">> =
  prepareBuiltinMotion<"prepare" | "ready" | "release" | "relax">(() =>
    AutoMovieMotionCompiler.human<"prepare" | "ready" | "release" | "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "poseKeys", index: 0, stopOnRefusal: true },
        {
          type: "input",
          operation: "custodyLaunch",
          index: 1,
          over: [0, 1],
          stopOnRefusal: true,
        },
        { type: "input", operation: "handShape", index: 2 },
      ],
      policy: { decisive: "release" },
    }),
  );
