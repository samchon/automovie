import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IRollHeading } from "./IRollHeading";

/** A body on what it touches at one second. */
export interface IRollLook {
  /** The root in the world. */
  readonly root: IAutoMovieRigidTransform;

  /** The root without anything added, in the axes of the anchor. */
  readonly stated: IAutoMovieRigidTransform;

  /** The coordinates without anything added. */
  readonly values: Float64Array;

  /** Greatest distance of a touch from the point about which something is turned, metres. */
  readonly reach: number;

  /** What follows the way of its lead, in the same order at every second of a stretch. */
  readonly headings: readonly IRollHeading[];

  /**
   * Find the rates of the state.
   *
   * @param turns How fast the direction of each heading turns, radians per second.
   */
  readonly move: (turns: readonly number[]) => Float64Array;
}
