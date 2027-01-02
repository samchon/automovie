import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelShape,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieModelShapePattern,
  IAutoMovieModelShapeSheet,
} from "@automovie/interface";

import { mirrorOutline } from "./mirrorOutline";

/**
 * Expand any closing mirror entries in the outlines of a shape.
 *
 * Returns the input shape unchanged when none of its outlines end with a mirror.
 */
export function mirrorShapeOutlines<Shape extends IAutoMovieModelShape>(
  shape: Shape,
): Shape {
  switch (shape.type) {
    case "extrusion":
      return mirrorExtrusion(shape) as Shape;
    case "sheet":
      return mirrorSheet(shape) as Shape;
    case "pattern":
      return mirrorPattern(shape) as Shape;
    default:
      return shape;
  }
}

function mirrorRings(
  rings: readonly (readonly IAutoMovieModelOutlinePoint[])[] | undefined,
): readonly (readonly IAutoMovieModelOutlinePoint[])[] | undefined {
  if (rings === undefined) return undefined;
  let changed: boolean = false;
  const expanded: (readonly IAutoMovieModelOutlinePoint[])[] = new Array<
    readonly IAutoMovieModelOutlinePoint[]
  >(rings.length);
  for (let i: number = 0; i < rings.length; ++i) {
    const ring: readonly IAutoMovieModelOutlinePoint[] = rings[i]!;
    const next: readonly IAutoMovieModelOutlinePoint[] = mirrorOutline(ring);
    if (next !== ring) changed = true;
    expanded[i] = next;
  }
  return changed ? expanded : rings;
}

function mirrorExtrusion(
  shape: IAutoMovieModelShapeExtrusion,
): IAutoMovieModelShapeExtrusion {
  const outer: readonly IAutoMovieModelOutlinePoint[] = mirrorOutline(shape.outer);
  const holes: readonly (readonly IAutoMovieModelOutlinePoint[])[] | undefined =
    mirrorRings(shape.holes);
  if (outer === shape.outer && holes === shape.holes) return shape;
  return {
    ...shape,
    outer,
    ...(holes !== undefined ? { holes } : {}),
  };
}

function mirrorSheet(
  shape: IAutoMovieModelShapeSheet,
): IAutoMovieModelShapeSheet {
  const outline: readonly IAutoMovieModelOutlinePoint[] = mirrorOutline(shape.outline);
  const holes: readonly (readonly IAutoMovieModelOutlinePoint[])[] | undefined =
    mirrorRings(shape.holes);
  if (outline === shape.outline && holes === shape.holes) return shape;
  return {
    ...shape,
    outline,
    ...(holes !== undefined ? { holes } : {}),
  };
}

function mirrorPattern(
  shape: IAutoMovieModelShapePattern,
): IAutoMovieModelShapePattern {
  if (!("element" in shape)) {
    const { rule } = shape;
    if (rule.type !== "strings" || !("outline" in rule.panel)) return shape;
    const panel = rule.panel;
    const outline: readonly IAutoMovieModelOutlinePoint[] = mirrorOutline(panel.outline);
    const holes: readonly (readonly IAutoMovieModelOutlinePoint[])[] | undefined =
      mirrorRings(panel.holes);
    if (outline === panel.outline && holes === panel.holes) return shape;
    return {
      ...shape,
      rule: {
        ...rule,
        panel: {
          ...panel,
          outline,
          ...(holes !== undefined ? { holes } : {}),
        },
      },
    };
  }
  const element: IAutoMovieModelShape = mirrorShapeOutlines(shape.element);
  if (shape.rule.type === "lattice") {
    const { fill, loose } = shape.rule;
    const nextLoose: readonly (readonly IAutoMovieModelOutlinePoint[])[] | undefined =
      mirrorRings(loose);
    if ("outline" in fill) {
      const outline: readonly IAutoMovieModelOutlinePoint[] = mirrorOutline(fill.outline);
      const holes: readonly (readonly IAutoMovieModelOutlinePoint[])[] | undefined =
        mirrorRings(fill.holes);
      if (
        element === shape.element &&
        outline === fill.outline &&
        holes === fill.holes &&
        nextLoose === loose
      )
        return shape;
      return {
        ...shape,
        element,
        rule: {
          ...shape.rule,
          fill: {
            ...fill,
            outline,
            ...(holes !== undefined ? { holes } : {}),
          },
          ...(nextLoose !== undefined ? { loose: nextLoose } : {}),
        },
      };
    }
    if (element === shape.element && nextLoose === loose) return shape;
    return {
      ...shape,
      element,
      rule: {
        ...shape.rule,
        ...(nextLoose !== undefined ? { loose: nextLoose } : {}),
      },
    };
  }
  if (shape.rule.type === "growth" && shape.rule.within) {
    const withinShape: IAutoMovieModelShape = mirrorShapeOutlines(shape.rule.within.shape);
    if (element === shape.element && withinShape === shape.rule.within.shape) return shape;
    return {
      ...shape,
      element,
      rule: {
        ...shape.rule,
        within: {
          ...shape.rule.within,
          shape: withinShape,
        },
      },
    };
  }
  return element === shape.element ? shape : { ...shape, element };
}
