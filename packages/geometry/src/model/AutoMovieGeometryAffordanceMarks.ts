import type {
  IAutoMovieAffordance,
  IAutoMovieMark,
  IAutoMovieMarkAffordances,
} from "@automovie/interface";

import { AFFORDANCE_MARK_COLORS } from "../internal/affordance-marks/AFFORDANCE_MARK_COLORS";
import { markAffordances } from "../internal/affordance-marks/markAffordances";

/** Shows a model's joints and sites on an inspection picture. */
export namespace AutoMovieGeometryAffordanceMarks {
  /**
   * The marks of joints and sites.
   *
   * Each gives an arrow from its frame's origin along `+Y`, the way out of the
   * contact, and, where its kind states a size, the outline of that extent: a
   * line for a `handle`, `bar`, `ledge`, `rein` and `stirrup`, a rectangle for a
   * `seat`, `surface`, `pedal` and `aperture`, a circle for a `wheel` and a
   * `circular-aperture`, a spoke for a `crank` and the whole run of a `slider`.
   * A site without a kind gives its surface.
   *
   * A mark's path is `<path>/affordance/<id>` and its kind
   * `affordance/<kind>`, or `affordance/site` without one, so a request can
   * select by model, by site or by kind.
   *
   * @returns One or two marks per joint or site, in world coordinates.
   */
  export function of(
    props: IAutoMovieMarkAffordances.IProps,
  ): IAutoMovieMark[] {
    return markAffordances(props);
  }

  /** The sRGB colour, as `0xrrggbb`, of the marks of a kind. */
  export function color(kind: IAutoMovieAffordance["kind"]): number {
    return AFFORDANCE_MARK_COLORS[kind ?? "site"];
  }
}
