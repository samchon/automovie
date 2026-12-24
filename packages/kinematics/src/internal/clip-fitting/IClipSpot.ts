import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A frame on a numbered link of the recording. */
export interface IClipSpot {
  /** Number of the link, -1 for the world of the recording. */
  readonly link: number;

  /** The frame there. */
  readonly at: IAutoMovieRigidTransform;
}
