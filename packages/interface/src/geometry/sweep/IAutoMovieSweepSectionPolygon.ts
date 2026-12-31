import type { IAutoMovieModelBow } from "../../model/declaration/IAutoMovieModelBow";
import type { IAutoMovieModelEllipticArc } from "../../model/declaration/IAutoMovieModelEllipticArc";
import type { IAutoMovieSweepSection } from "./IAutoMovieSweepSection";

/** A simple loop of straight sides through explicit and sampled corners. */
export interface IAutoMovieSweepSectionPolygon {
  /** Selects piecewise-linear polygon evaluation. */
  type: "polygon";

  /**
   * One or more entries in boundary order. Each point gives one corner.
   * An elliptic arc or a bow gives the corners sampled along it. After
   * expansion the loop must have at least three corners. Its last corner
   * joins its first without repeating it. A whole ellipse can supply the
   * loop by itself.
   *
   * An arc or a bow runs to the one that stands in the same place at the next
   * station. All of them take as many edges as the one that asks for most.
   *
   * @minItems 1
   */
  points: (IAutoMovieSweepSection.IPoint | IAutoMovieModelEllipticArc | IAutoMovieModelBow)[];
}
