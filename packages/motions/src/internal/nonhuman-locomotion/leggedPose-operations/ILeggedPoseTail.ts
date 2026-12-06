import type { IAutoMovieVector3 } from "@automovie/interface";

/** The tail, prepared once. */
export interface ILeggedPoseTail<Link extends string> {
  link: Link;
  parent: Link;
  /** The tail's joint at rest in its parent's frame. */
  root: IAutoMovieVector3;
  /** Its far end at rest in its parent's frame. */
  tip: IAutoMovieVector3;
  /** Its pendulum frequency, hertz. */
  frequency: number;
}
