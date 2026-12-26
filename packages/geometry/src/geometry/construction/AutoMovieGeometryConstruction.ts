import type {
  IAutoMovieConstructionCurve,
  IAutoMovieMark,
} from "@automovie/interface";

import { markConstructionCurves as markConstructionCurvesImplementation } from "../../internal/solid-construction/markConstructionCurves";

/** Public operations on the curves that a form was drawn from. */
export namespace AutoMovieGeometryConstruction {
  /**
   * Turn the construction curves of one built form into inspection marks that
   * follow the scene object the form was built into.
   *
   * Each curve becomes one polyline mark, closed for a section ring, of kind
   * `curve/section`, `curve/guide` or `curve/axis`. Its path is `anchor`
   * followed by the curve's `id`, such as `hero/torso/section/3`, so a pattern
   * that selects the form's object selects its curves, and one pattern can name
   * one ring. The curve's points are the form at rest in the object's local
   * frame, which is why the object is the anchor. A curve that was flagged
   * stays flagged.
   *
   * | Kind            | Label           | Colour         |
   * | --------------- | --------------- | -------------- |
   * | `curve/section` | `section curve` | Blue `59a0f4`  |
   * | `curve/guide`   | `guide curve`   | Green `59cb89` |
   * | `curve/axis`    | `axis curve`    | Cyan `00e5ff`  |
   *
   * @param curves The curves of one form.
   * @param anchor Path of the scene object the form was built into, or the
   *   empty string for the scene root.
   * @returns One mark per curve, in the curves' order.
   */
  export function markConstructionCurves(
    curves: readonly IAutoMovieConstructionCurve[],
    anchor: string,
  ): IAutoMovieMark[] {
    return markConstructionCurvesImplementation(curves, anchor);
  }
}
