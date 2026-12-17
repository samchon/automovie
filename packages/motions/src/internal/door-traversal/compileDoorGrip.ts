import type { IAutoMovieMotionHumanComposition } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HumanTravelLeafOpenDoorInstant as Instant } from "./HumanTravelLeafOpenDoorInstant";

/** Grip the handle at operand zero over the given support, with occurrence-bound policy. */
export function compileDoorGrip(
  base: IAutoMovieMotionHumanComposition<Instant>["base"],
  onBaseFailure?: IAutoMovieMotionHumanComposition<Instant>["onBaseFailure"],
): ReturnType<typeof AutoMovieMotionCompiler.human<Instant>> {
  return prepareBuiltinMotion<Instant>(() =>
    AutoMovieMotionCompiler.human<Instant>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base,
      ...(onBaseFailure !== undefined && { onBaseFailure }),
      parts: [{ type: "input", operation: "gripOn", index: 0, over: [0] }],
      policy: {},
    }),
  );
}
