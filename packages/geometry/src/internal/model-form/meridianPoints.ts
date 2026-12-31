import type { IAutoMovieModelDrawing, IAutoMovieModelEllipticArc } from "@automovie/interface";

import type { ITurnedPoint } from "../form-geometry/ITurnedPoint";
import { arcSegments } from "./arcSegments";
import { drawingBudget } from "./drawingBudget";
import { ellipseAxes } from "./ellipseAxes";
import { ellipsePoints } from "./ellipsePoints";
import { prepareScaleProfile } from "./prepareScaleProfile";
import { profileFraction } from "./profileFraction";

/**
 * Expand once for a drawing with explicit closure or a solid with implicit closure.
 *
 * @param within Metres an edge may lie off an arc. Omit for what a drawing permits.
 */
export function meridianPoints(
  profile: readonly (ITurnedPoint | IAutoMovieModelEllipticArc | IAutoMovieModelDrawing.IRadialSpan)[],
  closure: "explicit" | "implicit",
  within?: number,
): ITurnedPoint[] {
  drawingBudget(profile.length);
  const points: ITurnedPoint[] = [];
  let afterCurve = false;
  for (const item of profile) {
    if ("samples" in item) {
      const { span: [from, to], length, radii: [a, b], samples } = item;
      if (from >= to || length <= 0 || length === Infinity ||
          a < 0 || b < 0 || a === Infinity || b === Infinity)
        throw new RangeError("A radial span needs increasing cuts, positive length and nonnegative radii");
      const scale = prepareScaleProfile(item);
      const start = { x: a * scale(from), y: 0 };
      const end = { x: b * scale(to), y: length };
      // A finite radius times a finite scale can overflow.
      if (start.x === Infinity || end.x === Infinity)
        throw new RangeError("The scaled radius exceeds the finite range");
      if (!meets(start)) points.push(start);
      for (const [at, factor] of samples) {
        if (at <= from) continue;
        if (at >= to) break;
        drawingBudget(points.length + 2);
        const t = profileFraction(at, from, to);
        const x = factor * (t <= 0.5 ? a + (b - a) * t : b + (a - b) * (1 - t));
        const y = t * length;
        // The scaled radius can overflow, and close stations can round together.
        if (x === Infinity || y <= points.at(-1)!.y || y >= length)
          throw new RangeError("Radial span stations must be finite and distinct");
        points.push({ x, y });
      }
      points.push(end);
      drawingBudget(points.length);
      afterCurve = true;
    } else if ("center" in item) {
      const full = Math.abs(item.to - item.from) === 360;
      if (full && profile.length !== 1)
        throw new RangeError("A whole ellipse forms a meridian on its own.");
      // Inverting a girth can be expensive. Reuse the axes for the bound and the points.
      const radii = ellipseAxes(item);
      const count = arcSegments(item, radii, within);
      drawingBudget(points.length + count + 1);
      const arc = ellipsePoints(item, radii, count);
      for (let i = 0; i < arc.length; ++i)
        if (i !== 0 || !meets(arc[i]!)) points.push(arc[i]!);
      if (full && closure === "explicit") points.push(points[0]!);
      afterCurve = true;
    } else {
      if (!afterCurve || !meets(item)) points.push(item);
      afterCurve = false;
    }
  }
  if (closure === "implicit" && points.length > 1 && meets(points[0]!)) points.pop();
  return points;

  function meets(point: ITurnedPoint): boolean {
    const previous = points.at(-1);
    return previous !== undefined && previous.x === point.x && previous.y === point.y;
  }
}
