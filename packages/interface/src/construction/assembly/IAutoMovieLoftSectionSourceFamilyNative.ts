import type { IAutoMovieLoftViewRead } from "../chart/IAutoMovieLoftViewRead";

/** The `kind: "native"` variant of `IAutoMovieLoftSectionSourceFamily`. */
export interface IAutoMovieLoftSectionSourceFamilyNative {
  /**
   * Selects the complete native scalar family already oriented into the
   * receiving layer's station/phase chart.
   */
  kind: "native";

  /**
   * Four extent and four shoulder jets in cyclic +u,+v,-u,-v order, each
   * [value, first physical-station derivative, second physical-station
   * derivative]. Extent units are mm, mm/mm, 1/mm; shoulder units are
   * unitless, 1/mm, 1/mm². bind requires dense triples, positive extent
   * values and shoulder values strictly between zero and one. These triples
   * are scalar jets, not spatial vectors.
   */
  inputs: IAutoMovieLoftViewRead.IJets;
}
