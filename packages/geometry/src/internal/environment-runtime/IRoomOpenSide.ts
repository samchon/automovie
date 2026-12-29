import type { IAutoMovieVector3 } from "@automovie/interface";

/** One unclosed side of an enclosed region, keeping its open width in metres. */
export interface IRoomOpenSide {
  /** Authored side identifier. */
  readonly id: string;
  /** Width of the unclosed gap along that side in metres. */
  readonly width: number;
  /** Optional world-space outline of the open side for view and acoustic queries. */
  readonly outline?: readonly IAutoMovieVector3[];
}
