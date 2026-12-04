import type { IColors } from "../QuadrupedProportions";

import type { IMeasures } from "./IMeasures";
import type { IConstruction } from "./IConstruction";

/**
 * One caller-normalized shape with construction and display inputs.
 */
export interface IProps {
  /*
   * SI reference measurements/proxies and their normalization height.
   */
  measures: IMeasures;

  /*
   * Four fore control lengths in metres at reference height.
   */
  fore: readonly [number, number, number, number];

  /*
   * Four hind control lengths in metres at reference height.
   */
  hind: readonly [number, number, number, number];

  /*
   * Explicit authored directions and shape ratios.
   */
  construction: IConstruction;

  /*
   * Authored display colors; no photometric measurement is implied.
   */
  colors: Readonly<IColors>;

  /*
   * Admitted instance height in metres, defaulting to the reference height.
   */
  withersHeight?: number;
}
