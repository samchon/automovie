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
   * The sketches hold one half, from one midline point to the other. The other
   * half reflects it.
   */
  readonly symmetric?: boolean;
  /** Edge length of the finest mesh cells in millimetres. */
  readonly detail: number;
  /** All sketches with the same number of points, matched one to one. */
  readonly profiles: readonly IHumanProfile[];
  /** Points that close the ends, from the first and the last rig point. */
  readonly start: AutoMovieVector3Tuple;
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
