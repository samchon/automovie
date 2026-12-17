import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { CoatPartnerPhase } from "./CoatPartnerPhase";

/** Hold a jacket at another performer's collar, then let them wear it. */
export const COAT_PARTNER: ReturnType<
  typeof AutoMovieMotionCompiler.human<CoatPartnerPhase, "relax">
> = prepareBuiltinMotion<CoatPartnerPhase, "relax">(() =>
  AutoMovieMotionCompiler.human<CoatPartnerPhase, "relax">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
    policy: {
      family: "coatPartner",
      interrupts: {
        any: [
          {
            window: { start: "relax", end: 1 },
            kind: "inertialize",
            entry: 0,
          },
        ],
      },
      decisive: "jacketWorn",
    },
  }),
);
