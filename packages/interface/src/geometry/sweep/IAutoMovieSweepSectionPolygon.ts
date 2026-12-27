import type { IAutoMovieModelBow } from "../../model/declaration/IAutoMovieModelBow";
import type { IAutoMovieModelEllipticArc } from "../../model/declaration/IAutoMovieModelEllipticArc";
import type { IAutoMovieSweepSection } from "./IAutoMovieSweepSection";

/** Closed simple polygon with explicit corners joined by straight sides. */
export interface IAutoMovieSweepSectionPolygon {
  /** Selects piecewise-linear polygon evaluation. */
  type: "polygon";

  /**
   * Corners in boundary order, at least three of them, and the elliptic arcs and
   * bowed ways that stand for the corners along them. Supply a simple loop with
   * implicit closure.
   *
   * An arc or a bow runs to the one that stands in the same place at the next
   * station. All of them take as many edges as the one that asks for most.
   *
   * @minItems 1
   */
  points: (IAutoMovieSweepSection.IPoint | IAutoMovieModelEllipticArc | IAutoMovieModelBow)[];
}
