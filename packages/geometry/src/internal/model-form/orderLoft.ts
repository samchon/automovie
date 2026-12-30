import type {
  IAutoMovieModelDrawing,
  IAutoMovieModelShapeLoft,
} from "@automovie/interface";

type Loft = IAutoMovieModelShapeLoft;
type Loop = IAutoMovieModelDrawing.ILoop;

/** Apply a single row and corner permutation to every boundary before resolving anchors. */
export function orderLoft(shape: Loft): Loft {
  if (!shape.order) return shape;
  const { order, ...source } = shape;
  const { rows, knots } = ordering(order);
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

/** Preserve the curve and knot metadata of the first retained sample at a tied position. */
export function orderDrawingLoop(loop: Loop): Loop {
  if (!loop.order) return loop;
  const { order, ...source } = loop;
  const { rows, knots } = ordering(order);
  const sections = rows ? rows(source.sections) : source.sections;
  if (!knots) return { ...source, sections };
  return { ...source, sections: sections.map((section) => {
    if (section.outline.some((item) => !("point" in item)))
      throw new RangeError("Ordered loft knots require point sections");
    return { ...section, outline: knots(section.outline) };
  }) };
}

function ordering({ sections, knots }: IAutoMovieModelShapeLoft.IOrder) {
  return {
    rows: sections && permutation(sections, 2),
    knots: knots && permutation(knots, 3),
  };
}

function permutation(keys: readonly IAutoMovieModelShapeLoft.IKey[], minimum: number) {
  const indices: number[] = [];
  for (const [i, { at, enabled = 1 }] of keys.entries()) {
    if (!Number.isFinite(at) || (enabled !== 0 && enabled !== 1))
      throw new RangeError("A loft order needs finite positions and conditions of zero or one");
    if (enabled) indices.push(i);
  }
  indices.sort((a, b) => keys[a]!.at - keys[b]!.at);
  const kept = indices.filter((i, k) => !k || keys[i]!.at !== keys[indices[k - 1]!]!.at);
  if (kept.length < minimum)
    throw new RangeError("An ordered loft needs at least two sections and three knots");
  return <T>(items: readonly T[]): T[] => {
    if (items.length !== keys.length)
      throw new RangeError("A loft order needs one key per section or knot");
    return kept.map((i) => items[i]!);
  };
}
