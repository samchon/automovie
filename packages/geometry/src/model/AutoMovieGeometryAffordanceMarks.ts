import type {
  IAutoMovieMark,
  IAutoMovieMarkAffordances,
  IAutoMovieModelPlace,
} from "@automovie/interface";

import { AFFORDANCE_MARK_COLORS } from "../internal/affordance-marks/AFFORDANCE_MARK_COLORS";
import { markAffordances } from "../internal/affordance-marks/markAffordances";

/** Shows a model's joints and sites on an inspection picture. */
export namespace AutoMovieGeometryAffordanceMarks {
  /**
   * The marks of joints and sites.
   *
   * Each gives an arrow from its frame's origin along `+Y`, the way out of the
   * contact, and an outline of its extent: the whole run of a joint that slides along
   * the plane of its contact, the arm of one that turns without end, and else the
   * surface at which it touches.
   *
   * A mark's path is `<path>/affordance/<id>` and its kind
   * `affordance/<kind>`, or `affordance/site` without one, so a request can
   * select by model, by site or by kind. Its label names the joint as its author does.
   *
   * @returns One or two marks per joint or site, in world coordinates.
   */
  export function of(
    props: IAutoMovieMarkAffordances.IProps,
  ): IAutoMovieMark[] {
    return markAffordances(props);
  }

  /**
   * The sRGB colour, as `0xrrggbb`, of the marks of a kind.
   */
  export function color(kind: IAutoMovieModelPlace["kind"]): number {
    return AFFORDANCE_MARK_COLORS[kind ?? "site"];
  }
}
