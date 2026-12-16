import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { compileBalanceWalk } from "./compileBalanceWalk";

/**
 * The beam's native footwork or keyed support as the base, then an optional
 * carried pole continuing the walker's custody over the support.
 */
export const prepareBalanceWalk: Readonly<
  Record<"footwork" | "support", ReturnType<typeof AutoMovieMotionCompiler.human<string>>>
> = {
  footwork: compileBalanceWalk("footwork"),
  support: compileBalanceWalk("support"),
};
