import type { AutoMovieCompilerSide } from "../../compiler/AutoMovieCompilerSide";
import type { IAutoMovieStagedSampleBody } from "./IAutoMovieStagedSampleBody";

/**
 * The state of every body at one second and side.
 *
 * It has one form for every body, whoever moved it.
 */
export interface IAutoMovieStagedSample {
  /** The second that was asked for. */
  readonly second: number;

  /** From which side it was read. */
  readonly side: AutoMovieCompilerSide;

  /** The bodies in the order of the motion. */
  readonly bodies: readonly IAutoMovieStagedSampleBody[];

  /** Numbers of the relations that hold. */
  readonly relations: Int32Array;
}
