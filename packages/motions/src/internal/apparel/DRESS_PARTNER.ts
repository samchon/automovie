import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { DressPartnerPhase } from "./DressPartnerPhase";

/** Lay a held wearable on another performer, who wears it from `stroke`. */
export const DRESS_PARTNER: ReturnType<
  typeof AutoMovieMotionCompiler.human<DressPartnerPhase>
> = prepareBuiltinMotion<DressPartnerPhase>(() =>
  AutoMovieMotionCompiler.human<DressPartnerPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
    policy: { interrupts: {}, decisive: "stroke" },
  }),
);
