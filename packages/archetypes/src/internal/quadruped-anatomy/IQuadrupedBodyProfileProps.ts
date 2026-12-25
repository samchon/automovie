import type { AutoMovieArchetypeQuadrupedEars } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEars";
import type { IQuadrupedBodyProfileConstruction } from "./IQuadrupedBodyProfileConstruction";
import type { IQuadrupedBodyProfileMeasures } from "./IQuadrupedBodyProfileMeasures";
import type { IQuadrupedProportionsColors } from "./IQuadrupedProportionsColors";

/**
 * One caller-normalized shape with construction and display inputs.
 */
export interface IQuadrupedBodyProfileProps {
  /**
   * SI reference measurements/proxies and their normalization height.
   */
  measures: IQuadrupedBodyProfileMeasures;

  /**
   * Four fore control lengths in metres at reference height.
   */
  fore: readonly [number, number, number, number];

  /**
   * Four hind control lengths in metres at reference height.
   */
  hind: readonly [number, number, number, number];

  /**
   * Explicit estimated directions and shape ratios.
   */
  construction: IQuadrupedBodyProfileConstruction;

  /** The plates of the ears, where the head itself has them. */
  ears?: AutoMovieArchetypeQuadrupedEars.IProfile;

  /**
   * Authored display colors; no photometric measurement is implied.
   */
  colors: Readonly<IQuadrupedProportionsColors>;
}
