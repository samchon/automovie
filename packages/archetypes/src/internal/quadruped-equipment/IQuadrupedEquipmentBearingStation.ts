import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A bearing's station on the barrel: its vertex and the oval's unit outward
 * normal there, both about the axis.
 */
export interface IQuadrupedEquipmentBearingStation {
  /** The barrel ring vertex, metres from the axis. */
  point: IAutoMovieVector3;

  /** The oval's unit outward normal at the vertex. */
  normal: IAutoMovieVector3;
}
