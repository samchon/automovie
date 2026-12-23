import type { IAutoMovieExpression } from "../../expression/IAutoMovieExpression";
import type { IAutoMovieHumanVisemeWeights } from "../../human/face/IAutoMovieHumanVisemeWeights";
import type { IAutoMoviePose } from "../../pose/IAutoMoviePose";

/**
 * A pose plus optional expression sampled at one instant of a clip.
 * sampleMotion retargets pose.skeleton to the motion id, interpolates clinical
 * joint degrees and root TRS, and uses null when neither endpoint expresses.
 * Endpoint expressions and nested endpoint pose data may alias the clip.
 *
 * @todo Waits for the engine's goal with a start instant, a frame, bounds and a
 *   tolerance. Then that goal replaces the human defaults here.
 */
export interface IAutoMovieMotionSample {
  /** Interpolated body pose at the sampled instant. */
  pose: IAutoMoviePose;

  /** Interpolated expression, or `null` when the motion has none. */
  expression: IAutoMovieExpression | null;

  /**
   * The mouth of the performer's lines, apart from the expression a rig lays it
   * over, and `sil` between them. Absent: the performer speaks no line.
   */
  visemes?: IAutoMovieHumanVisemeWeights;

  /**
   * How far the jaw opens in the visemes, against a voice at conversation level.
   * Absent: 1.
   *
   * @minimum 0
   */
  voiceEffort?: number;
}
