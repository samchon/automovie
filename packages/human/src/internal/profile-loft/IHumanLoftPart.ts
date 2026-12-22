import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanProfile } from "./IHumanProfile";

/**
 * One body part: a path over the rig and the sketches it carries.
 *
 * A paired part describes the left side. The right side reflects it.
 */
export interface IHumanLoftPart {
  /** Rig points joined by straight lines. */
  readonly path: readonly IHumanLoftPart.IStation[];
  /** Direction that the sketches' front axis follows at the first rig point. */
  readonly front: AutoMovieVector3Tuple;
  /**
   * A part on the midline holds its left half only. `around`: each sketch runs
   * from one midline point to the other. `along`: the first sketch lies on the
   * midline plane and the others run to the left end.
   */
  readonly symmetric?: "around" | "along";
  /** Edge length of the finest mesh cells in millimetres. */
  readonly detail: number;
  /** All sketches with the same number of points, matched one to one. */
  readonly profiles: readonly IHumanProfile[];
  /**
   * Point that closes the first end, from the first rig point. A part symmetric
   * along its path reflects its end instead.
   */
  readonly start?: AutoMovieVector3Tuple;
  /** Point that closes the last end, from the last rig point. */
  readonly end: AutoMovieVector3Tuple;
}

export namespace IHumanLoftPart {
  /** Joint of the shared skeleton and an offset from it in millimetres. */
  export interface IStation {
    readonly joint: string;
    /** Left, up and forward. */
    readonly offset?: AutoMovieVector3Tuple;
  }
}
