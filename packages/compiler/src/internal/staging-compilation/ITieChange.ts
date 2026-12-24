import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

/** A second at which ties between the coordinates of a body engage, let go or turn back. */
export interface ITieChange {
  /** Id of the body. */
  readonly body: string;

  /** The second. */
  readonly second: number;

  /** What each coupling of its rig remembers from there on, in their order. */
  readonly states: readonly AutoMovieGeometryRigRoomOperations.ITieState[];

  /**
   * Whether it is the last change of the body. Ties that undo their own condition would change
   * without end, so they keep these states.
   */
  readonly stays: boolean;
}
