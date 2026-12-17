import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HeldToolWorkPhase } from "./HeldToolWorkPhase";
import { compileHeldToolWork } from "./compileHeldToolWork";

/** Move the tool to its authored work pose by the squeeze. */
export const HELD_TOOL_MOVED_WORK: ReturnType<typeof AutoMovieMotionCompiler.human<HeldToolWorkPhase>> =
  prepareBuiltinMotion<HeldToolWorkPhase>(() =>
    compileHeldToolWork("custodyMove"),
  );
