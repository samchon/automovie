import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { GROUP_REACTION_POLICY } from "./GROUP_REACTION_POLICY";
import type { GroupReactionPhase } from "./GroupReactionPhase";

/** An unresolved focus is the gaze part's own refusal after the placed stroke. */
export const prepareGroupUnfocused: ReturnType<typeof AutoMovieMotionCompiler.human<GroupReactionPhase>> =
  prepareBuiltinMotion<GroupReactionPhase>(() =>
    AutoMovieMotionCompiler.human<GroupReactionPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "prepared", index: 2 },
      ],
      policy: GROUP_REACTION_POLICY,
    }),
  );
