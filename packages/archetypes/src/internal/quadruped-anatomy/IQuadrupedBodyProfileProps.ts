import type { IQuadrupedProportionsColors } from "./IQuadrupedProportionsColors";

import type { IQuadrupedBodyProfileMeasures } from "./IQuadrupedBodyProfileMeasures";
import type { IQuadrupedBodyProfileConstruction } from "./IQuadrupedBodyProfileConstruction";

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
   * Explicit authored directions and shape ratios.
   */
  construction: IQuadrupedBodyProfileConstruction;

  /**
   * Authored display colors; no photometric measurement is implied.
   */
  colors: Readonly<IQuadrupedProportionsColors>;

  /**
   * Admitted instance height in metres, defaulting to the reference height.
   */
  withersHeight?: number;
}
