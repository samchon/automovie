import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a line lies on a round body. */
export interface ILineContact {
  readonly type: "contact";
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;

  /** Length on the body, metres. */
  readonly length: number;

  /** Angle about the body, radians. */
  readonly turn: number;

  /** The point at a share of the length. */
  readonly at: (share: number) => IAutoMovieVector3;
}
