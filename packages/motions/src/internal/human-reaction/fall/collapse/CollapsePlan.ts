import type { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import type { CollapseInstant } from "./CollapseInstant";

/** One declared collapse shape, bound per occurrence. */
export type CollapsePlan = ReturnType<typeof AutoMovieMotionCompiler.human<CollapseInstant>>;
