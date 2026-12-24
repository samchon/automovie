import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";


/** A cap's active domain and its small complementary weight, kept unrounded. */
export interface CapReading {
  /** Weight value and its physical station derivatives. */
  jet: IAutoMovieViewSectionField.IStationJet;

  /** Independently evaluated one-minus-weight, including beside the pole. */
  complement: number;

  /** A source-support decision, never inferred from a rounded weight. */
  active: boolean;
}
