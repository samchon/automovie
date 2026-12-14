import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanAuditPreparedShapes } from "../IHumanAuditPreparedShapes";

/**
 * A part the arm's reading places.
 */
export interface IArmPart {
  /**
   * Its probes, in its frame.
   */
  readonly probes: readonly IAutoMovieVector3[];

  /**
   * Its bounding sphere's centre in its own frame.
   */
  readonly centre: IAutoMovieVector3;

  /**
   * Its bounding sphere's radius, metres.
   */
  readonly radius: number;

  /**
   * Its prepared shape bounds, hull faces, and non-hull distance readers.
   */
  readonly shapes: IHumanAuditPreparedShapes;
}
