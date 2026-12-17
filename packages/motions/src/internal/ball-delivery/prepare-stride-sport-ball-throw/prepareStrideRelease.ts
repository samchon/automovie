import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { Instant } from "./Instant";

/**
 * Strike the arm over the planted stride through release, launch the ball
 * from that arm, then open the hand over the original context. A refused arm
 * or launch ends the delivery with its prefix. The prepared base is the
 * planted stride. Operands are the arm, the launch and the fingers.
 */
export const prepareStrideRelease: ReturnType<typeof AutoMovieMotionCompiler.human<Exclude<Instant, "start" | "end">>> =
  prepareBuiltinMotion<Exclude<Instant, "start" | "end">>(() =>
    AutoMovieMotionCompiler.human<Exclude<Instant, "start" | "end">>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        {
          type: "input",
          operation: "reachStrike",
          index: 0,
          over: [0],
          stopOnRefusal: true,
        },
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
