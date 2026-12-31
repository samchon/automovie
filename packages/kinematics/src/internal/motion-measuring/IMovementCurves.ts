import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** The curves of some bodies with what they place. A finished motion is one, and so is a stretch of a movement. */
export interface IMovementCurves {
  readonly curves: readonly IAutoMovieStagedCurve[];

  /** By the number of the body. One that nobody reads can be missing. */
  readonly bodies: readonly IMovementCurves.IBody[];
}
export namespace IMovementCurves {
  /** What moves one body. */
  export type IBody = Pick<IAutoMovieStagedBody, "rig" | "coordinates" | "still" | "placements" | "parted">;
}
