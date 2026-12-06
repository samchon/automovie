import type { IAutoMovieVector3 } from "@automovie/interface";

/** The delivery's displayed wrist landmark and clock. */
export interface IDelivery {
  /** Wrist relative to the shoulder, in arm lengths. +X points outward. */
  wrist: IAutoMovieVector3;
  elevation: number;
  deliver: number;
}
