import type { IAutoMovieResolvedPose } from "@automovie/interface";

/** A body that hangs on a link of another one without being held there in every direction. */
export interface IHung {
  /** Number of the body. */
  readonly body: number;

  /** The link that bears it. */
  readonly on: { readonly body: number; readonly link: number };

  /** The pose in which it hung there last, with both bodies in it. */
  readonly from: IAutoMovieResolvedPose;
}
