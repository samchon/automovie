import type { IAutoMovieMotionLegged } from "@automovie/interface";

/** A diagonal or lateral pair of a footfall row, with the table's index of its fore limb. */
export interface ILeggedTablePair<Effector extends string> {
  fore: number;
  pair: IAutoMovieMotionLegged.IPair<Effector>;
}
