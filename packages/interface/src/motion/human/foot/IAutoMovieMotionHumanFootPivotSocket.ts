import type { IAutoMovieMotionHumanFoot } from "./IAutoMovieMotionHumanFoot";

/** A pivot at one of the body's own foot points. */
export interface IAutoMovieMotionHumanFootPivotSocket {
  /** Discriminant of the named pivot. */
  type: "socket";

  /**
   * A bearing sole socket, the body's `sole` socket, or `mtp`, the toes'
   * joint; a socket riding the toes bends with the toes' flexion.
   */
  socket: IAutoMovieMotionHumanFoot.Socket | "sole" | "mtp";

  /** Never present: a named pivot states no offset. */
  offset?: never;
}
