import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { TransferInstant } from "./prepare-assisted-transfer-role/TransferInstant";

/** Keep the helper's entry and grip the partner's palm on the shared transfer clock. */
export const compileAssistedHelper: ReturnType<
  typeof AutoMovieMotionCompiler.human<Exclude<TransferInstant, "start" | "end">>
> = prepareBuiltinMotion<Exclude<TransferInstant, "start" | "end">>(() =>
  AutoMovieMotionCompiler.human<Exclude<TransferInstant, "start" | "end">>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "gripOn", index: 0 }],
    policy: {},
  }),
);
