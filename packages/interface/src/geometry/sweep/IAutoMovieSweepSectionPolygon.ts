import type { IAutoMovieSweepSection } from "./IAutoMovieSweepSection";

/** Closed simple polygon with explicit corners joined by straight sides. */
export interface IAutoMovieSweepSectionPolygon {
  /** Selects piecewise-linear polygon evaluation. */
  type: "polygon";

  /**
   * At least three finite corners in boundary order. Supply a simple loop
   * with implicit closure.
   *
   * @minItems 3
   */
  points: IAutoMovieSweepSection.IPoint[];
}
