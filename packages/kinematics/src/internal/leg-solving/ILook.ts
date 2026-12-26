import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IMovement } from "./IMovement";
import type { retimeCorrections } from "./retimeCorrections";

/** A test of the movement with what it was asked of, so that the next one can begin at it. */
export interface ILook extends AutoMovieKinematicsBaseChecking.ILast {
  /** Rate limits that can be kept by giving the step more time. */
  readonly timing: ReturnType<typeof retimeCorrections>;

  /** The distances that it heard, with the movement that they were read from. */
  readonly distances: AutoMovieKinematicsClearanceMeasuring.ILast;

  /** The runs of loose things that lay in the movement. */
  readonly runs: IMovement["runs"];

  /** The frames on loose parts that it was tested with. They are among `tracks` too. */
  readonly followed: readonly AutoMovieKinematicsFrameReading.ITrack[];
}
