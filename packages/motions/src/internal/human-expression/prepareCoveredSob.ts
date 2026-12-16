import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Heave eight sobs over the cover hold, then lay the bound palm on the cheek
 * over the entry and the sobs once they succeed. Each occurrence binds the
 * shared release cuts.
 */
export const prepareCoveredSob: ReturnType<
  typeof AutoMovieMotionCompiler.human<"prepare" | "cover" | "release">
> = prepareBuiltinMotion<"prepare" | "cover" | "release">(() =>
  AutoMovieMotionCompiler.human<"prepare" | "cover" | "release">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [
      {
        type: "of",
        props: {
          start: "cover",
          end: "release",
          count: 8,
          envelope: "sine2",
          events: "sob",
          stroke: {
            type: "joint",
            angles: {
              chest: [-4, 0, 0],
              leftShoulder: [0, 6, 0],
              rightShoulder: [0, 6, 0],
            },
          },
        },
      },
      { type: "input", operation: "reachFace", index: 0, over: [0, 1] },
    ],
    policy: { family: "cry", decisive: "cover" },
  }),
);
