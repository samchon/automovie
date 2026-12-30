import type { IAutoMovieConstructionLoft, IAutoMovieModelDrawing } from "@automovie/interface";

import { arcSegments } from "./arcSegments";
import { drawingBudget } from "./drawingBudget";
import { ellipseAxes } from "./ellipseAxes";
import { ellipsePoints } from "./ellipsePoints";

type Knot = IAutoMovieConstructionLoft.IKnot;

/** Expand arcs before corresponding corners and marks are matched across stations. */
export function sectionKnots(
  outline: IAutoMovieModelDrawing.ISection["outline"],
  cells: number,
  copies: number,
): Knot[] {
  if (outline.every((entry): entry is Knot => "point" in entry)) return outline;
  const knots: Knot[] = [];
  let afterArc = false;
  for (const entry of outline) {
    if ("point" in entry) {
      append(entry, afterArc);
      afterArc = false;
      continue;
    }
    const radii = ellipseAxes(entry);
    const count = arcSegments(entry, radii);
    const full = Math.abs(entry.to - entry.from) === 360;
    if (full && (outline.length !== 1 || entry.end !== undefined))
      throw new RangeError("A whole ellipse stands alone and has no separate end.");
    drawingBudget(cells + copies * (knots.length + count + (full ? 0 : 1)));
    const points = ellipsePoints(entry, radii, count);
    for (let i = 0; i < points.length; ++i) {
      const { x, y } = points[i]!;
      const end = i === 0 ? entry.start : i === count ? entry.end : undefined;
      append({ ...end, point: [x, y] }, i === 0);
    }
    afterArc = true;
  }
  if (knots.length > 1 && (afterArc || "center" in outline[0]!)) {
    const last = knots.at(-1)!;
    if (samePoint(knots[0]!, last)) {
      knots[0] = joined(knots[0]!, last);
      knots.pop();
    }
  }
  return knots;

  function append(knot: Knot, join: boolean): void {
    const last = knots.at(-1);
    if (join && last && samePoint(last, knot)) knots[knots.length - 1] = joined(last, knot);
    else knots.push(knot);
  }
}

function samePoint(a: Knot, b: Knot): boolean {
  return a.point[0] === b.point[0] && a.point[1] === b.point[1];
}

function joined(a: Knot, b: Knot): Knot {
  if (a.mark !== undefined && b.mark !== undefined && a.mark !== b.mark)
    throw new RangeError("A shared arc endpoint cannot carry two different marks.");
  const mark = a.mark ?? b.mark;
  return {
    point: a.point,
    ...(a.corner || b.corner ? { corner: true } : {}),
    ...(mark === undefined ? {} : { mark }),
  };
}
