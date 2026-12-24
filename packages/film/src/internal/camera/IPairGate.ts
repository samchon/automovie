import type { IAutoMovieVector3 } from "@automovie/interface";

/** What a two-region placement fixes before the regions are measured. */
export interface IPairGate {
  /** Unit rays through the two picture points in the camera's frame. */
  readonly rays: readonly [IAutoMovieVector3, IAutoMovieVector3];
  /** Angle between the rays in radians. */
  readonly angle: number;
  readonly theta: number;
  readonly phi: number;
  readonly up: IAutoMovieVector3;
}
