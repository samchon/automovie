import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { HELD_TOOL_WORK_POLICY } from "./HELD_TOOL_WORK_POLICY";
import type { HeldToolWorkPhase } from "./HeldToolWorkPhase";

/**
 * Compile one custody operation before the base, then drive the held tool
 * only after that custody succeeds. A custody refusal keeps the policy.
 */
export function compileHeldToolWork(
  custody: "custodyCarry" | "custodyMove",
): ReturnType<typeof AutoMovieMotionCompiler.human<HeldToolWorkPhase>> {
  return AutoMovieMotionCompiler.human<HeldToolWorkPhase>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: custody, index: 0, at: "beforeBase" },
      { type: "input", operation: "handDriveHeld", index: 1, requires: [1] },
    ],
    policy: HELD_TOOL_WORK_POLICY,
  });
}
