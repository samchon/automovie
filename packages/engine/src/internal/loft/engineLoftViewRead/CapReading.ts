import type { IAutoMovieViewSectionField } from "@automovie/interface";

/*
 * The cap's actual active domain and small complementary weight survive rounded
 * values.
 */
export interface CapReading {
  /*
   * Weight value and its actual physical station derivatives.
   */
  jet: IAutoMovieViewSectionField.IStationJet;

  /*
   * Independently evaluated one-minus-weight, including beside the pole.
   */
  complement: number;

  /*
   * A source-support decision, never inferred from a rounded primal weight.
   */
  active: boolean;
}
