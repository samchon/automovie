import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

import type { ITieChange } from "../joint-keeping/ITieChange";

/** What the ties of the rigs remember when a leg begins, for each body that has ties which can change. */
export interface ILegTies {
  /** What each coupling remembers, by the id of the body. */
  readonly states: ReadonlyMap<
    string,
    readonly AutoMovieGeometryRigRoomOperations.ITieState[]
  >;

  /** The changes so far, in order of time. */
  readonly changes: readonly ITieChange[];

  /**
   * Whether the states of the bodies that begin to exist in the leg were read from their played begin.
   * Before that they are those of the pose in which the body is declared.
   */
  readonly isRead: boolean;
}
