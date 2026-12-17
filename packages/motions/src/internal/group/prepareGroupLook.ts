import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { GROUP_REACTION_POLICY } from "./GROUP_REACTION_POLICY";
import type { GroupReactionPhase } from "./GroupReactionPhase";

/** The gaze tracks the focus over the entered support and the placed stroke. */
export const prepareGroupLook: ReturnType<typeof AutoMovieMotionCompiler.human<GroupReactionPhase>> =
  prepareBuiltinMotion<GroupReactionPhase>(() =>
    AutoMovieMotionCompiler.human<GroupReactionPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "input", operation: "lookAt", index: 0, over: [0, 1] },
      ],
      policy: GROUP_REACTION_POLICY,
    }),
  );
