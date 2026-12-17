import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { GroupReactionEvent } from "./GroupReactionEvent";
import type { GroupReactionPhase } from "./GroupReactionPhase";

/** React to a shared cue over any support, the gaze on its focus. */
export const GROUP_REACTION: ReturnType<
  typeof AutoMovieMotionCompiler.human<GroupReactionPhase, GroupReactionEvent>
> = prepareBuiltinMotion<GroupReactionPhase, GroupReactionEvent>(() =>
  AutoMovieMotionCompiler.human<GroupReactionPhase, GroupReactionEvent>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      decisive: "reaction",
      overlay: true,
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: { start: "retract", end: 1 } }],
      }),
    },
  }),
);
