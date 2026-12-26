import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMovement } from "../leg-solving/IMovement";

/** A movement that is led around what it came too near to. */
export interface ILedAround {
  readonly movement: IMovement;

  /**
   * The distances of the movement before it was led around, or `null` when nobody has measured them. Where
   * no way was needed they are those of `movement` as well.
   */
  readonly distances: AutoMovieKinematicsClearanceMeasuring.ILast | null;
}
