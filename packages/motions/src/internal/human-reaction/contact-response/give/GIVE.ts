import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import type { ContactResponseInstant } from "../ContactResponseInstant";

/** Keep the entered stance on the live clock under the bound head or trunk response. */
export const GIVE: ReturnType<typeof AutoMovieMotionCompiler.human<ContactResponseInstant>> =
  prepareBuiltinMotion<ContactResponseInstant>(() =>
    AutoMovieMotionCompiler.human<ContactResponseInstant>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [],
      tail: { type: "prepared", index: 0 },
      policy: { decisive: "strokeStart" },
    }),
  );
