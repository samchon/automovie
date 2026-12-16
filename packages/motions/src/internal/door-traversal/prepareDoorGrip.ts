import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HumanTravelLeafOpenDoorInstant as Instant } from "./HumanTravelLeafOpenDoorInstant";

/** Keep the original reach context and judge lean against the selected stance or walk. */
export const prepareDoorGrip: ReturnType<typeof AutoMovieMotionCompiler.human<Instant>> =
  prepareBuiltinMotion<Instant>(() =>
    AutoMovieMotionCompiler.human<Instant>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [{ type: "input", operation: "gripOn", index: 0 }],
      policy: { yields: ["head"] },
    }),
  );
