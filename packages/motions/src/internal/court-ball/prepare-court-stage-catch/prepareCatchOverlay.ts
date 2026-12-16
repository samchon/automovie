import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { PrepareHumanBase } from "../../part-composition/PrepareHumanBase";

/** Compose a carried catch: the prepared base and reception as an overlay of the carrier. */
export const prepareCatchOverlay: PrepareHumanBase =
  prepareBuiltinMotion<string>((): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [{ type: "prepared", index: 1 }],
      policy: { overlay: true },
    }),
  );
