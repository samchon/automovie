import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { ILedWay } from "../way-playing/ILedWay";
import type { IMovement } from "./IMovement";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import type { retimeCorrections } from "./retimeCorrections";

/** A test of the movement with what it was asked of, so that the next one can begin at it. */
export interface ILook extends AutoMovieKinematicsBaseChecking.ILast {
  /** Rate limits that can be kept by giving the step more time. */
  readonly timing: ReturnType<typeof retimeCorrections>;

  /** The distances that it heard, with the movement that they were read from. */
  readonly distances: AutoMovieKinematicsClearanceMeasuring.ILast;

  /** The declared ways through the world. Where they lead stands among `wanted` too. */
  readonly ways: readonly ILedWay[];

  /** What was measured from outside, from which `forces` is made. */
  readonly outside: IMovement["outside"];

  /** What pushes from outside in each phase. */
  readonly forces: readonly AutoMovieKinematicsBaseChecking.IForces[];

  /** What was asked of the simulations, from which `loose` is made. */
  readonly requests: ITimed["requests"];

  /** What the simulations move in each phase. */
  readonly loose: readonly AutoMovieKinematicsBaseChecking.ILoose[];

  /** What a movement has shown to touch, from which `blows` is made. */
  readonly touches: ITimed["touches"];

  /** The impacts that no edge of a relation tells. */
  readonly blows: readonly AutoMovieKinematicsBaseChecking.IBlow[];

  /** The frames of other movements, with those on loose parts behind them. */
  readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];

  /** The runs of loose things that lay in the movement. */
  readonly runs: IMovement["runs"];

  /** The frames on loose parts that it was tested with. They are among `tracks` too. */
  readonly followed: readonly AutoMovieKinematicsFrameReading.ITrack[];

  /** What was told while these frames were followed. Whoever takes them over tells it again. */
  readonly heard: readonly Parameters<IPasses["tell"]>[];
}
