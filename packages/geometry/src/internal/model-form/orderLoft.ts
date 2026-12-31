import type { IAutoMovieModelShapeLoft } from "@automovie/interface";

import { loftOrdering } from "./loftOrdering";

/** Apply a single row and corner permutation to every boundary before resolving anchors. */
export function orderLoft(shape: IAutoMovieModelShapeLoft): IAutoMovieModelShapeLoft {
  if (!shape.order) return shape;
  const { order, ...source } = shape;
  const { rows, knots } = loftOrdering(order);
  const surface = (sections: readonly IAutoMovieModelShapeLoft.Section[]) => {
    const selected = rows ? rows(sections) : sections;
    if (!knots) return selected;
    return selected.map((section) => {
      if ("radius" in section)
        throw new RangeError("Ordered loft knots require point sections");
      return knots(section);
    });
  };
  return {
    ...source,
    outer: surface(source.outer),
    ...(source.inner && { inner: surface(source.inner) }),
    ...(source.holes && { holes: source.holes.map(surface) }),
  };
}
