import type { IAutoMovieHumanPair } from "./IAutoMovieHumanPair";

/**
 * Lip and cheek action units used in speech, as intensities from rest (0) to
 * maximum (1), FACS letter grades A to E at about 0.2, 0.4, 0.6, 0.8 and 1
 * (Ekman and Friesen 1978, FACS). Upper lip first, then the mouth corners, the
 * lower lip and whole-mouth shapes. Units that act on one side separately take
 * a left and right value, the person's own sides.
 *
 * `AutoMovieHumanMouthExpression` resolves each into the rule displacements of
 * `AutoMovieHumanMouthDeformation`. The skin is open along the lips' contact
 * line, so lips that part do not stretch across it.
 */
export interface IAutoMovieHumanLipExpression {
  /**
   * AU10, levator labii superioris: the upper lip rises.
   *
   * Accepted range [0, 1].
   */
  upperLipRaiser?: IAutoMovieHumanPair<number>;

  /**
   * AU12, zygomaticus major: the mouth corner pulls up and back.
   *
   * Accepted range [0, 1].
   */
  lipCornerPuller?: IAutoMovieHumanPair<number>;

  /**
   * AU15, depressor anguli oris: the mouth corner lowers.
   *
   * Accepted range [0, 1].
   */
  lipCornerDepressor?: IAutoMovieHumanPair<number>;

  /**
   * AU20, risorius with platysma: the mouth corner stretches sideways.
   *
   * Accepted range [0, 1].
   */
  lipStretcher?: IAutoMovieHumanPair<number>;

  /**
   * AU16, depressor labii inferioris: the lower lip lowers.
   *
   * Accepted range [0, 1].
   */
  lowerLipDepressor?: IAutoMovieHumanPair<number>;

  /**
   * AU17, mentalis: the chin's skin and the lower lip push up, as when the
   * lower lip meets the upper teeth for /f/.
   *
   * Accepted range [0, 1].
   */
  chinRaiser?: number;

  /**
   * AU18, incisivus labii: the lips push forward and gather (pucker).
   *
   * Accepted range [0, 1].
   */
  lipPucker?: number;

  /**
   * AU22, orbicularis oris: the lips funnel outward.
   *
   * Accepted range [0, 1].
   */
  lipFunneler?: number;

  /**
   * AU23, orbicularis oris: the lips tighten and thin.
   *
   * Accepted range [0, 1].
   */
  lipTightener?: number;

  /**
   * AU24, orbicularis oris: the lips press together.
   *
   * Accepted range [0, 1].
   */
  lipPressor?: number;

  /**
   * AU25: the lips part, without requiring the jaw to drop.
   *
   * Accepted range [0, 1].
   */
  lipsPart?: number;

  /**
   * AU28, orbicularis oris: the lips are sucked in over the teeth.
   *
   * Accepted range [0, 1].
   */
  lipSuck?: number;

  /**
   * AU34, cheek puff: air inflates the cheeks with the lips closed.
   *
   * Accepted range [0, 1].
   */
  cheekPuff?: number;
}
