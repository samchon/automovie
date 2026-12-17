import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HeldToolWorkPhase } from "./HeldToolWorkPhase";
import { compileHeldToolWork } from "./compileHeldToolWork";

/** Carry the tool in place through the work. */
export const HELD_TOOL_CARRIED_WORK: ReturnType<typeof AutoMovieMotionCompiler.human<HeldToolWorkPhase>> =
  prepareBuiltinMotion<HeldToolWorkPhase>(() =>
    compileHeldToolWork("custodyCarry"),
  );
