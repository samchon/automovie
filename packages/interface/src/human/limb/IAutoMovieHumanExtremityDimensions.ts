import type { IAutoMovieHumanPair } from "../anatomy/IAutoMovieHumanPair";
import type { IAutoMovieHumanBodyAnatomy } from "../body/IAutoMovieHumanBodyAnatomy";
import type { IAutoMovieHumanArmIdentity } from "./IAutoMovieHumanArmIdentity";
import type { IAutoMovieHumanFingerGirths } from "./IAutoMovieHumanFingerGirths";
import type { IAutoMovieHumanFingerLengths } from "./IAutoMovieHumanFingerLengths";
import type { IAutoMovieHumanLegIdentity } from "./IAutoMovieHumanLegIdentity";

/**
 * Independent hand, foot and leg dimensions. Lengths use millimetres. Omission
 * declares the corresponding domain absent. Each field is its identity field's
 * anatomical measurement, taken on its own side; a value taken by another
 * definition, such as a source mesh's own path, is a different measurement
 * and does not belong here.
 */
export interface IAutoMovieHumanExtremityDimensions {
  /** Independently supplied left and right hand lengths and breadth, with the lengths and the girths of single fingers where they were taken. */
  hands?: IAutoMovieHumanPair<
    Pick<
      IAutoMovieHumanArmIdentity,
      "handLength" | "palmLength" | "thumbLength" | "handBreadth"
    > & IAutoMovieHumanFingerLengths & IAutoMovieHumanFingerGirths
  >;

  /** Independently supplied left and right foot dimensions. */
  feet?: IAutoMovieHumanPair<
    Pick<
      IAutoMovieHumanLegIdentity,
      "footLength" | "footBreadth" | "ankleHeight"
    >
  >;

  /**
   * Lengths of the left and of the right leg, for a person whose legs are not equal. A
   * measure that is absent on one side is that of the body, or where the body states
   * none, that of the other side. Each hip and knee stands at the height of its own leg.
   */
  legs?: IAutoMovieHumanPair<Pick<IAutoMovieHumanBodyAnatomy, "inseam" | "midpatellaHeight">>;
}
