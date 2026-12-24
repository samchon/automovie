import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IGlyphComponent } from "./IGlyphComponent";
import type { IGlyphOutline } from "./IGlyphOutline";
import type { IOutlinePoint } from "./IOutlinePoint";
import { MAX_GLYPH_POINTS } from "./MAX_GLYPH_POINTS";

/**
 * Append a component to the outline of a composite glyph.
 *
 * Joined point numbers address the points of the outlines alone. The four metric points
 * that the format numbers after them belong to hinting, so a component that names one is
 * refused.
 *
 * @param maximum Most points that the font declares for a composite glyph.
 */
export function place(
  glyph: number,
  outline: IGlyphOutline,
  component: IGlyphComponent,
  source: IGlyphOutline,
  maximum: number | null = null,
): void {
  const first: number = outline.points.length;
  if (first + source.points.length > MAX_GLYPH_POINTS)
    throw new Error(
      `TrueType composite glyph ${glyph} has more than ${MAX_GLYPH_POINTS} points, the most that the format numbers`,
    );
  if (maximum !== null && first + source.points.length > maximum)
    throw new Error(
      `TrueType composite glyph ${glyph} has ${first + source.points.length} points or more, past the ${maximum} that maxCompositePoints of the font's maxp table declares`,
    );
  const [a, b, c, d]: IGlyphComponent["matrix"] = component.matrix;
  const joint: IGlyphComponent["place"] = component.place;
  let x: number;
  let y: number;
  if (joint.type === "offset") ({ x, y } = joint);
  else {
    const base: IOutlinePoint | undefined = outline.points[joint.base];
    const own: IOutlinePoint | undefined = source.points[joint.own];
    if (!base || !own)
      throw new Error(
        `TrueType composite glyph ${glyph} joins point ${joint.own} of component ${component.glyph} to point ${joint.base}, but they have ${source.points.length} and ${first} points`,
      );
    const [px, py]: AutoMovieVector2Tuple = own.point;
    x = base.point[0] - (a * px + c * py);
    y = base.point[1] - (b * px + d * py);
  }
  for (const { point, on } of source.points)
    outline.points.push({
      point: [
        a * point[0] + c * point[1] + x,
        b * point[0] + d * point[1] + y,
      ],
      on,
    });
  for (const end of source.ends) outline.ends.push(first + end);
  outline.depth = Math.max(outline.depth, source.depth + 1);
}
