import type { IAutoMovieHumanPair } from "../anatomy/IAutoMovieHumanPair";
import type { IAutoMovieHumanEye } from "./IAutoMovieHumanEye";
import type { IAutoMovieHumanEyeGlobeMeasures } from "./IAutoMovieHumanEyeGlobeMeasures";
import type { IAutoMovieHumanEyeTurn } from "./IAutoMovieHumanEyeTurn";
import type { IAutoMovieHumanMouth } from "./IAutoMovieHumanMouth";
import type { IAutoMovieHumanNose } from "./IAutoMovieHumanNose";

/** Resting eye, nose and mouth measurements between the Farkas landmarks. */
export interface IAutoMovieHumanFace {
  /** Eye openings; equal values retain a shared bilateral measurement. */
  eyePair: IAutoMovieHumanPair<IAutoMovieHumanEye>;

  /** Eyeballs behind the lids. Without them the published means of adults hold. */
  eyeGlobe?: IAutoMovieHumanPair<IAutoMovieHumanEyeGlobeMeasures>;

  /** How far the eyes turn. Without it the measured adults hold. */
  eyeTurn?: IAutoMovieHumanEyeTurn;

  /**
   * Euclidean three-dimensional distance between the two endocanthia,
   * millimetres.
   *
   * @exclusiveMinimum 0
   */
  intercanthalWidth: number;

  /** Nose dimensions. */
  nose: IAutoMovieHumanNose;

  /** Closed-mouth dimensions. */
  mouth: IAutoMovieHumanMouth;

  /**
   * How strong this person's own motions of the face are, as shares of the usual motion.
   * A key is a channel of the skin or the lids, such as `mouthSmileLeft`, or a control of the
   * tongue (`IAutoMovieHumanTonguePose`), such as `roll`. So 0.5 at `mouthSmileLeft` halves
   * the left side of a smile, and 0 at `roll` keeps the tongue flat. A motion without a key
   * has 1, and a share below 0 counts as 0. The jaw and the eyeballs take their own measures
   * instead.
   */
  gains?: Readonly<Record<string, number>>;
}
