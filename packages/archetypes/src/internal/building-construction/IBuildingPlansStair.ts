import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A stair with its resolved endpoints and exact adjoining slab cut.
 */
export interface IBuildingPlansStair {
  /**
   * Stair id scoped by the building.
   */
  readonly id: string;

  /**
   * Admitted logical room ids in ascent order.
   */
  readonly rooms: readonly [string, string];

  /**
   * Building-local landing endpoints in metres.
   */
  readonly endpoints: readonly [IAutoMovieVector3, IAutoMovieVector3];

  /**
   * Clear width across the flight in metres.
   */
  readonly width: number;

  /**
   * Number of equal steps, including the upper tread.
   */
  readonly steps: number;

  /**
   * Smaller clear height of the two attached rooms in metres.
   */
  readonly clearHeight: number;
}
