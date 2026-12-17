import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";

/** A room of a storey. */
export interface IAutoMovieEnvironmentRoom {
  /** Id, unique among the storey's rooms and openings. */
  id: string;

  /**
   * The centre lines of its walls on the building's plan. The free floor ends
   * half a wall inside them.
   */
  outline: IAutoMovieEnvironmentOutline;
}
