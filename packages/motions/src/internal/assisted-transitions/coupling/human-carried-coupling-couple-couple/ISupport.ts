import type {
  IAutoMovieMotionCoupling,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A point support of the borne body: its contact and where it presses.
 */
export interface ISupport
  extends Pick<
    IAutoMovieMotionCoupling.IContact,
    "part" | "region" | "on" | "kind"
  > {
  point: IAutoMovieVector3;
}
