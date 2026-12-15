import type { AutoMovieArchetypeMachine } from "../../architecture/interior/AutoMovieArchetypeMachine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

/**
 * The built cabinet with its drawn outside dimensions and mass.
 */
export interface IServiceCabinetCabinet<Id extends string> {
  /**
   * Builder carrying the exterior cabinet.
   */
  builder: AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeMachine.Dimension>;

  /**
   * Cabinet width along X, metres.
   */
  width: number;

  /**
   * Cabinet height above the floor, metres.
   */
  height: number;

  /**
   * Cabinet depth along Z, metres.
   */
  depth: number;

  /**
   * Total build mass, kilograms.
   */
  mass: number;
}
