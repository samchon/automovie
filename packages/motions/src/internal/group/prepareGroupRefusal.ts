import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { GroupReactionPhase } from "./GroupReactionPhase";

/** A refused stroke or placement keeps the entered support and its finding. */
export const prepareGroupRefusal: ReturnType<typeof AutoMovieMotionCompiler.human<GroupReactionPhase>> =
  prepareBuiltinMotion<GroupReactionPhase>(() =>
    AutoMovieMotionCompiler.human<GroupReactionPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [{ type: "prepared", index: 1 }],
      policy: { overlay: true },
    }),
  );
