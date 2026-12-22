import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Bodies read at the same anatomical places as the drawn one.
 *
 * Each mark is a point of a sketch. Every body says how far its own skin lies
 * from the drawn mark there, once both stand on that body's joints.
 */
export interface IHumanLoftBodies {
  /** Places on the left side and the midline. The right side reflects them. */
  readonly marks: readonly IHumanLoftBodies.IMark[];
  readonly list: readonly IHumanLoftBodies.IBody[];
}

export namespace IHumanLoftBodies {
  /** Part by name, sketch and point, counted as they are placed. */
  export type IMark = readonly [part: string, sketch: number, point: number];

  export interface IBody {
    readonly sex: "female" | "male";
    /** Sum of all tapes of the preset over the stature. */
    readonly bulk: number;
    /** Way of each mark in millimetres: left, up, forward. The drawn body has none. */
    readonly moves?: readonly AutoMovieVector3Tuple[];
  }
}
