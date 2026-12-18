import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { CLUTCH_REACH } from "./CLUTCH_REACH";
import { CLUTCH_RETURN } from "./CLUTCH_RETURN";
import { RELEASE_CUTS } from "./RELEASE_CUTS";

/**
 * Heave eight sobs with a palm on the cheek. The hold, the count and the angles
 * are provisional.
 */
export const COVERED_SOB: ReturnType<
  typeof AutoMovieMotionCompiler.human<"prepare" | "cover" | "release">
> = prepareBuiltinMotion<"prepare" | "cover" | "release">(() =>
  AutoMovieMotionCompiler.human<"prepare" | "cover" | "release">({
    type: "human",
    timing: {
      type: "sequence",
      props: {
        phases: [
          {
            name: "prepare",
            length: { type: "action-tempo", seconds: CLUTCH_REACH },
            fixed: true,
            event: false,
          },
          { name: "cover", length: 4, fixed: true, event: false },
          {
            name: "release",
            length: { type: "action-tempo", seconds: CLUTCH_RETURN },
            fixed: true,
          },
        ],
      },
    },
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
    policy: { family: "cry", decisive: "cover", interrupts: RELEASE_CUTS },
  }),
);
