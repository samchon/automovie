import type { IAutoMovieEnvironmentRoomFace } from "@automovie/interface";

import type { IRoomOpenSide } from "./IRoomOpenSide";

/** Geometric room measures supplied by Geometry to acoustic consumers (#8835). */
export interface IRoomAcousticsGeometry {
  /** Qualified space identifier of the room or enclosed region. */
  readonly spaceId: string;
  /** True when every boundary side is closed and volume is positive. */
  readonly enclosed: boolean;
  /** Enclosed volume in cubic metres. */
  readonly volumeCubicMeters: number;
  /** Total boundary surface area in square metres. */
  readonly surfaceSquareMeters: number;
  /** Inward-facing boundary faces with measured opening fills. */
  readonly faces: readonly IAutoMovieEnvironmentRoomFace[];
  /** Unclosed sides listed with their open widths in metres. */
  readonly openSides: readonly IRoomOpenSide[];
}
