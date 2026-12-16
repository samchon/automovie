import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { TransferInstant } from "./prepare-assisted-transfer-role/TransferInstant";

/**
 * The clasping hand over the prepared support: the arm reaches the clasp, and
 * its palm grips the partner's only once the reach succeeds.
 */
export const compileAssistedTransferClasp: ReturnType<
  typeof AutoMovieMotionCompiler.human<Exclude<TransferInstant, "start" | "end">>
> = prepareBuiltinMotion<Exclude<TransferInstant, "start" | "end">>(() =>
  AutoMovieMotionCompiler.human<Exclude<TransferInstant, "start" | "end">>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "prepared", index: 0 },
    parts: [
      { type: "input", operation: "reachArm", index: 0 },
      { type: "input", operation: "contact", index: 1, requires: [1] },
    ],
    policy: { yields: ["head"] },
  }),
);
