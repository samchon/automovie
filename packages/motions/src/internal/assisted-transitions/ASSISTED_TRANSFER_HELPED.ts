import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { AssistedTransferEvent } from "./AssistedTransferEvent";
import type { AssistedTransferPhase } from "./AssistedTransferPhase";

/** Change seats through the feet, with one hand held by the helper. */
export const ASSISTED_TRANSFER_HELPED: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    AssistedTransferPhase,
    AssistedTransferEvent
  >
> = prepareBuiltinMotion<AssistedTransferPhase, AssistedTransferEvent>(() =>
  AutoMovieMotionCompiler.human<AssistedTransferPhase, AssistedTransferEvent>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "support", index: 0 },
    parts: [{ type: "inputs", index: 0, over: [0] }],
    policy: { yields: ["head"] },
  }),
);
