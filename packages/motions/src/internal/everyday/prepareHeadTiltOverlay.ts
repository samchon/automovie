import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** A tilt over the entered support, composed as an overlay. Each occurrence binds its cuts. */
export const prepareHeadTiltOverlay: ReturnType<
  typeof AutoMovieMotionCompiler.human<"strokeStart" | "stroke" | "strokeEnd", "ready" | "relax">
> = prepareBuiltinMotion<"strokeStart" | "stroke" | "strokeEnd", "ready" | "relax">(() =>
  AutoMovieMotionCompiler.human<"strokeStart" | "stroke" | "strokeEnd", "ready" | "relax">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "lookTilt", index: 0 }],
    policy: { overlay: true },
  }),
);
