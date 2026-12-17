import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The placed bundle over the entered support, decisive once loaded. Each occurrence binds its cuts. */
export const prepareLaundryDeposit: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "loaded" | "released">
> = prepareBuiltinMotion<"approach" | "loaded" | "released">(() =>
  AutoMovieMotionCompiler.human<"approach" | "loaded" | "released">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
    policy: { decisive: "loaded" },
  }),
);
