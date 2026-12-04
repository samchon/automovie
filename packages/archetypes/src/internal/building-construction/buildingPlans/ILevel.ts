import type { AutoMovieArchetypeEnvironment } from "../../../environments/AutoMovieArchetypeEnvironment";

import type { IRoom } from "./IRoom";

/**
 * One normalized storey in local metres.
 */
export interface ILevel {
  /*
   * Path segment unique to this building.
   */
  readonly id: string;

  /*
   * Finished floor above the local origin, metres.
   */
  readonly elevation: number;

  /*
   * Clear storey height, metres.
   */
  readonly height: number;

  /*
   * Admitted rooms in author order.
   */
  readonly rooms: readonly IRoom[];

  /*
   * Owned copy of the aperture declarations.
   */
  readonly openings: readonly AutoMovieArchetypeEnvironment.IBuildingOpening[];
}
