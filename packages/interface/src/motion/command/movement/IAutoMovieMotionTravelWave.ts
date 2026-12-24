import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionWaveSerpenoid } from "./IAutoMovieMotionWaveSerpenoid";
import type { IAutoMovieMotionWaveTransverse } from "./IAutoMovieMotionWaveTransverse";

/**
 * A body wave running along a chain of links. On hinges the root turns with
 * the first link about the head, and each hinge by the turn between the links
 * beside it.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelWave {
  /** The body wave. */
  readonly type: "wave";

  /** The links' lengths, head to tail, metres, positive. */
  readonly links: readonly number[];

  /** The hinges, head to tail, one fewer than the links; none when absent. */
  readonly hinges?: readonly string[];

  /** The sideways unit direction in the chain's frame, square to +Z. */
  readonly plane: IAutoMovieVector3;

  /** How far the chain leaves the line ahead. */
  readonly shape: IAutoMovieMotionWaveSerpenoid | IAutoMovieMotionWaveTransverse;

  /**
   * The wave's length along the chain, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly wavelength: number;

  /** Hertz; negative travels toward the head. */
  readonly frequency: number;

  /** The head's phase at film second 0, turns; 0 when absent. */
  readonly phase?: number;
}
