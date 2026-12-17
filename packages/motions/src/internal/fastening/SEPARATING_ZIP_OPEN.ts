import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { SeparatingZipPhase } from "./SeparatingZipPhase";
import { compileSeparatingZip } from "./compileSeparatingZip";

/** Open the zip until the pin leaves the box. */
export const SEPARATING_ZIP_OPEN: ReturnType<typeof AutoMovieMotionCompiler.human<SeparatingZipPhase, "relax">> =
  prepareBuiltinMotion<SeparatingZipPhase, "relax">(() =>
    compileSeparatingZip("pinRemoved"),
  );
