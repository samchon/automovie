import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Over the entered support, the dressing hand lays the held item on the
 * partner's region (`planDressPartner`'s placement) and stays the pause.
 * The occurrence binds the clock, the placement, the family and the cuts.
 */
export const prepareDressPartner: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
      policy: { decisive: "stroke" },
    }),
  );
