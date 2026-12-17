import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { SeparatingZipPhase } from "./SeparatingZipPhase";
import { compileSeparatingZip } from "./compileSeparatingZip";

/** Close the zip to its seated stop. */
export const SEPARATING_ZIP_CLOSE: ReturnType<typeof AutoMovieMotionCompiler.human<SeparatingZipPhase, "relax">> =
  prepareBuiltinMotion<SeparatingZipPhase, "relax">(() =>
    compileSeparatingZip("zipClosed"),
  );
