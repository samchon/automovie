import type {
  IAutoMovieModelShapeNet,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { planarCross } from "../planar-intersection/planarCross";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { ellipseAxes } from "./ellipseAxes";
import { outlinePoints } from "./outlinePoints";
import { planarCuts } from "./planarCuts";

/** Intersect the actual ellipse, independently of the resolution used for its rim. */
export function netBed(
  shape: IAutoMovieModelShapeNet.IBed,
  draw: (a: IAutoMovieVector2, b: IAutoMovieVector2, column: boolean) => void,
): void {
  const { rows, columns, outline } = shape;
  if (
    !(Number.isInteger(rows) &&
    Number.isInteger(columns) &&
    rows >= 0 &&
    columns >= 0 &&
    rows + columns > 0)
  )
    throw new RangeError("A string bed needs nonnegative whole counts and at least one string");
  const opening = outline[0];
  if (
    opening &&
    "center" in opening &&
    outline.length === 1 &&
    Math.abs(opening.to - opening.from) === 360
  ) {
    const { center } = opening;
    const radii = ellipseAxes(opening);
    for (const column of [true, false]) {
      const count = column ? columns : rows;
      for (let i = 1; i <= count; ++i) {
        const t = (2 * i - count - 1) / (count + 1);
        const root = Math.sqrt((1 - t) * (1 + t));
        const x = center.x + radii.x * t;
        const y = center.y + radii.y * t;
        if (column)
          draw({ x, y: center.y - radii.y * root }, { x, y: center.y + radii.y * root }, true);
        else draw({ x: center.x - radii.x * root, y }, { x: center.x + radii.x * root, y }, false);
      }
    }
    return;
  }
  if (outline.some((p) => "center" in p))
    throw new RangeError("A curved string bed requires one complete ellipse");
  const points = outlinePoints(outline);
  const n = points.length;
  const failure = planarRingFailure(points, "String bed");
  if (failure) throw new RangeError(failure);
  const winding = Math.sign(measureDoubledPlanarArea(points));
  if (
    !winding ||
    points.some((a, i) => winding * planarCross(a, points[(i + 1) % n]!, points[(i + 2) % n]!) < 0)
  )
    throw new RangeError("A string bed requires a convex opening");
  for (const column of [true, false]) {
    const count = column ? columns : rows;
    const across = column ? "x" : "y";
    let low = Infinity;
    let high = -Infinity;
    for (const point of points) {
      low = Math.min(low, point[across]);
      high = Math.max(high, point[across]);
    }
    for (let i = 1; i <= count; ++i) {
      const at = low + (high - low) * (i / (count + 1));
      const cuts = planarCuts(points, column ? "y" : "x", at);
      if (cuts.length !== 2)
        throw new RangeError("A string must cross its opening once");
      if (column) draw({ x: at, y: cuts[0]! }, { x: at, y: cuts[1]! }, true);
      else draw({ x: cuts[0]!, y: at }, { x: cuts[1]!, y: at }, false);
    }
  }
}
