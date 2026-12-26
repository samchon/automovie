import type { IAutoMovieResolvedPart } from "@automovie/interface";

import type { IRootSection } from "../root-carrying/IRootSection";

/** The frame of a relation that moves when the relation does not hold. */
export interface IEdgeMover {
  /** Which of the two frames it is: 0 for `a`, 1 for `b`. */
  readonly moving: 0 | 1;

  /** Number of its body. */
  readonly body: number;

  /**
   * What moves it last: the coordinates of the nearest joint that may move, or the root. Whatever
   * decides one of them decides the frame, and what moves only the joints before it does not.
   */
  readonly last: IAutoMovieResolvedPart.IUnknown;

  /** What has its root just outside the contact while the other frame does not go either, or `null`. */
  readonly held: IRootSection | null;
}
