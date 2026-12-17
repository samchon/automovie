import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { CoatPartnerPhase } from "./CoatPartnerPhase";

/** Settle the held jacket on the partner over the entered support on the measured clock. */
export const prepareCoatPartnerJacket: ReturnType<typeof AutoMovieMotionCompiler.human<CoatPartnerPhase, "relax">> =
  prepareBuiltinMotion<CoatPartnerPhase, "relax">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<CoatPartnerPhase, "relax">> =>
      AutoMovieMotionCompiler.human<CoatPartnerPhase, "relax">({
        type: "human",
        timing: { type: "prepared", index: 0 },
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
