import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Juggle on the entered base and decide at the relax. The caller binds the settling cuts. */
export const JUGGLE: ReturnType<typeof AutoMovieMotionCompiler.human<"prepare" | "juggling", "relax">> =
  prepareBuiltinMotion<"prepare" | "juggling", "relax">(() =>
    AutoMovieMotionCompiler.human<"prepare" | "juggling", "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyJuggle", index: 0 }],
      policy: { family: "juggle", decisive: "relax" },
    }),
  );
