import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILineStop } from "./ILineStop";

/** Where a line lies on a round body. */
export interface ILineContact {
  readonly type: "contact";
  readonly body: ILineStop.IRound;
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;

  /** Length on the body, metres. */
  readonly length: number;

  /** Angle about the body, radians. */
  readonly turn: number;

  /** Distance from the centre or axis to the line centre, metres. */
  readonly radius: number;

  /** Point at a share of the length, optionally at a different radial distance in metres. */
  readonly at: (share: number, radius?: number) => IAutoMovieVector3;
  /** Oriented tangent, even when the neighbouring free stretch vanishes. */
  readonly tangent: (share: number) => IAutoMovieVector3;
}
