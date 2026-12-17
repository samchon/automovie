import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/**
 * The held source, then the placed stance and its lip path, decided as the
 * flow starts. A refused carry still publishes the stance, without the lip
 * path.
 */
export const POUR: ReturnType<typeof AutoMovieMotionCompiler.human<string>> = prepareBuiltinMotion<string>(
  () =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        {
          type: "input",
          operation: "custodyCarry",
          index: 0,
          at: "beforeBase",
          stopOnRefusal: true,
        },
      ],
      tail: { type: "prepared", index: 0 },
      policy: { decisive: "flowStart" },
    }),
);
