import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Climbs a route in the action's own `seconds`. */
export function climbCourse(
  context: IAutoMovieMotionHumanActionContext<{ seconds: number }>,
  route: IAutoMovieMotionHumanBase.IClimbRoute,
): ReturnType<typeof prepare> {
  return prepare(context, {
    operands: [{ type: "climb", props: { route, start: "start", end: "end" } }],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"climb">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"climb">({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "climb",
              length: { type: "parameter", name: "seconds" },
              fixed: true,
              event: false,
            },
          ],
        },
      },
      base: { type: "input", operation: "climb", index: 0 },
      parts: [],
      policy: {},
    }));
