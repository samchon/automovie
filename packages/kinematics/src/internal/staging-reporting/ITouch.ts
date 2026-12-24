import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A link by the number of its body. */
export interface ITouchLink {
  readonly body: number;
  readonly link: number;
}

/** Links that may touch, because something that the author stated brings them together. */
export interface ITouch {
  readonly a: readonly ITouchLink[];
  readonly b: readonly ITouchLink[];

  /** Its time with the way to it and the way from it. */
  readonly interval: IAutoMovieMotionInterval;

  /** Metres by which both surfaces give way at most, or 0 where neither states it. */
  readonly depth: number;
}
