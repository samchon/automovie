import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEars } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedEars";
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
  fore: IAutoMovieModelDeclaration.IBind<readonly [number, number, number, number], never>;

  /**
   * Four hind control lengths in metres at reference height.
   */
  hind: IAutoMovieModelDeclaration.IBind<readonly [number, number, number, number], never>;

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
