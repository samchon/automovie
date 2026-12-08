import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Footholds kept clear of a concave edge between authored footing planes: where
 * a steeper plane meets a gentler one below it, at the foot of a bank or the
 * bottom of a climb, a hoof landing within its pastern's length of the edge
 * lays the pastern back over the rising plane and into it. A landing that falls
 * within that reach moves away from the edge along its own plane until it is a
 * pastern's length clear, the nearer of the two sides the stride could take; a
 * convex edge, the top of a bank, keeps its landings.
 */
/**
 * Move a world foothold clear of the concave edges within a reach of it,
 * metres.
 */
export type QuadrupedCornerClear = (
  point: IAutoMovieVector3,
  reach: number,
) => IAutoMovieVector3;
