import type { IAutoMovieHumanPair } from "../anatomy/IAutoMovieHumanPair";
import type { IAutoMovieHumanBodyAnatomy } from "../body/IAutoMovieHumanBodyAnatomy";
import type { IAutoMovieHumanFingerGirths } from "./IAutoMovieHumanFingerGirths";
import type { IAutoMovieHumanFingerLengths } from "./IAutoMovieHumanFingerLengths";
import type { IAutoMovieHumanFootDimensions } from "./IAutoMovieHumanFootDimensions";
import type { IAutoMovieHumanHandDimensions } from "./IAutoMovieHumanHandDimensions";

/**
 * Independent hand, arm, foot and leg dimensions. Lengths use millimetres. Omission
 * declares the corresponding domain absent. Each field is the
 * anatomical measurement that it names, taken on its own side; a value taken by another
 * definition, such as a source mesh's own path, is a different measurement
 * and does not belong here.
 */
export interface IAutoMovieHumanExtremityDimensions {
  /** Independently supplied left and right hand lengths and breadth, with the lengths and the girths of single fingers where they were taken. */
  hands?: IAutoMovieHumanPair<
    IAutoMovieHumanHandDimensions & IAutoMovieHumanFingerLengths & IAutoMovieHumanFingerGirths
  >;

  /**
   * Lengths of the left and of the right arm without the hand, for a person whose arms are
   * not equal. A measure that is absent on one side is that of the body, or where the body
   * states none, that of the other side. Both arms hang from shoulders of one height.
   */
  arms?: IAutoMovieHumanPair<Pick<IAutoMovieHumanBodyAnatomy, "upperArmLength" | "forearmLength">>;

  /** Independently supplied left and right foot dimensions. */
  feet?: IAutoMovieHumanPair<IAutoMovieHumanFootDimensions>;

  /**
   * Lengths of the left and of the right leg, for a person whose legs are not equal. A
   * measure that is absent on one side is that of the body, or where the body states
   * none, that of the other side. Each hip and knee stands at the height of its own leg.
   */
  legs?: IAutoMovieHumanPair<Pick<IAutoMovieHumanBodyAnatomy, "inseam" | "midpatellaHeight">>;
}
