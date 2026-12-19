import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import type { AssistedTransferEvent } from "./AssistedTransferEvent";
import type { AssistedTransferPhase } from "./AssistedTransferPhase";

/** Stand as entered and hold the hand of the person who is helped. */
export const ASSISTED_TRANSFER_HELPER: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    AssistedTransferPhase,
    AssistedTransferEvent
  >
> = AutoMovieMotionCompiler.human<AssistedTransferPhase, AssistedTransferEvent>({
  type: "human",
  timing: { type: "input" },
  base: { type: "entered", props: {} },
  parts: [{ type: "inputs", index: 0 }],
  policy: {},
});
