import type {
  AutoMovieVector2Tuple,
  IAutoMovieFont,
} from "@automovie/interface";

import { formatCount } from "../text/formatCount";
import type { IGlyphComponent } from "./IGlyphComponent";
import type { IGlyphOutline } from "./IGlyphOutline";
import type { IOutlinePoint } from "./IOutlinePoint";

/**
 * Append a component to the outline of a composite glyph.
 *
 * Joined point numbers address the points of the outlines alone. The four metric points
 * that the format numbers after them belong to hinting, so a component that names one is
 * placed without an offset, as one that names no point at all.
 */
export function place(
  glyph: number,
  outline: IGlyphOutline,
  component: IGlyphComponent,
  source: IGlyphOutline,
  findings: IAutoMovieFont.IFinding[],
): void {
  const first: number = outline.points.length;
  const [a, b, c, d]: IGlyphComponent["matrix"] = component.matrix;
  const joint: IGlyphComponent["place"] = component.place;
  let x: number = 0;
  let y: number = 0;
  if (joint.type === "offset") ({ x, y } = joint);
  else {
    const base: IOutlinePoint | undefined = outline.points[joint.base];
    const own: IOutlinePoint | undefined = source.points[joint.own];
    if (base === undefined || own === undefined)
      findings.push({
        path: `glyf[${glyph}]`,
        reason: `Point ${joint.own} of component ${component.glyph}, which has ${formatCount(source.points.length, "point")}, is joined to point ${joint.base} of the ${first} before it. The component was placed without an offset.`,
      });
    else {
      const [px, py]: AutoMovieVector2Tuple = own.point;
      x = base.point[0] - (a * px + c * py);
      y = base.point[1] - (b * px + d * py);
    }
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
  if (component.metrics) outline.origin = source.origin;
}
