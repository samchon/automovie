import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

/** The bounds of one trust row. */
export type ITrustBound = Pick<IAutoMovieMotionHumanQuadraticProgram.IRow, "l" | "u">;
