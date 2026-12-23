import type { IAutoMovieHumanPair } from "../anatomy/IAutoMovieHumanPair";
import type { IAutoMovieHumanArmIdentity } from "./IAutoMovieHumanArmIdentity";
import type { IAutoMovieHumanFingerLengths } from "./IAutoMovieHumanFingerLengths";
import type { IAutoMovieHumanLegIdentity } from "./IAutoMovieHumanLegIdentity";

/**
 * Independent hand and foot dimensions. Lengths use millimetres. Omission
 * declares the corresponding domain absent. Each field is its identity field's
 * anatomical measurement, taken on its own side; a value taken by another
 * definition, such as a source mesh's own path, is a different measurement
 * and does not belong here.
 */
export interface IAutoMovieHumanExtremityDimensions {
  /** Independently supplied left and right hand lengths and breadth, with the lengths of single fingers where they were taken. */
  hands?: IAutoMovieHumanPair<
    Pick<
      IAutoMovieHumanArmIdentity,
      "handLength" | "palmLength" | "thumbLength" | "handBreadth"
    > & IAutoMovieHumanFingerLengths
  >;

  /** Independently supplied left and right foot dimensions. */
  feet?: IAutoMovieHumanPair<
    Pick<
      IAutoMovieHumanLegIdentity,
      "footLength" | "footBreadth" | "ankleHeight"
    >
  >;

  /**
   * Requested ankle assembly; omitted means joined. Generation is not
   * implemented.
   */
  footAssembly?: "independent" | "joined";
}
