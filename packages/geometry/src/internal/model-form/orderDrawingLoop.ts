import type { IAutoMovieModelDrawing } from "@automovie/interface";

import { loftOrdering } from "./loftOrdering";

type Loop = IAutoMovieModelDrawing.ILoop;

/** Preserve the curve and knot metadata of the first retained sample at a tied position. */
export function orderDrawingLoop(loop: Loop): Loop {
  if (!loop.order) return loop;
  const { order, ...source } = loop;
  const { rows, knots } = loftOrdering(order);
  const sections = rows ? rows(source.sections) : source.sections;
  if (!knots) return { ...source, sections };
  return { ...source, sections: sections.map((section) => {
    if (section.outline.some((item) => !("point" in item)))
      throw new RangeError("Ordered loft knots require point sections");
    return { ...section, outline: knots(section.outline) };
  }) };
}
