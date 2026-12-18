import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelShape,
  IAutoMovieModelShapeLoft,
  IAutoMovieVector3,
} from "@automovie/interface";

export function replaceModelShapeAnchors(
  shape: IAutoMovieModelShape,
  read: (anchor: IAutoMovieModelAnchor) => IAutoMovieVector3,
): IAutoMovieModelShape {
  const point = <Point extends object>(
    value: Point | IAutoMovieModelAnchor,
  ): Point | IAutoMovieVector3 => ("part" in value ? read(value) : value);
  const outline = (
    points: readonly IAutoMovieModelOutlinePoint[],
  ): IAutoMovieModelOutlinePoint[] =>
    points.map((value): IAutoMovieModelOutlinePoint => {
      if (!("part" in value)) return value;
      const { x, y }: IAutoMovieVector3 = read(value);
      return { x, y };
    });
  const section = (
    value: IAutoMovieModelShapeLoft.Section,
  ): IAutoMovieModelShapeLoft.Section =>
    "segments" in value ? value : value.map(point);
  switch (shape.type) {
    case "convex":
      return { ...shape, points: shape.points.map(point) };
    case "path":
      return { ...shape, points: shape.points.map(point) };
    case "loft":
      return {
        ...shape,
        outer: shape.outer.map(section),
        ...(shape.inner && { inner: shape.inner.map(section) }),
      };
    case "extrusion":
      return {
        ...shape,
        outer: outline(shape.outer),
        ...(shape.holes && { holes: shape.holes.map(outline) }),
      };
    case "sheet":
      return {
        ...shape,
        outline: outline(shape.outline),
        ...(shape.holes && { holes: shape.holes.map(outline) }),
      };
    case "net":
      return "outline" in shape
        ? { ...shape, outline: outline(shape.outline) }
        : shape;
    case "assembly":
    case "bar":
    case "box":
    case "capsule":
    case "cone":
    case "cylinder":
    case "dome":
    case "drape":
    case "ellipsoid":
    case "foliage":
    case "growth":
    case "masonry":
    case "oval":
    case "plate":
    case "revolution":
    case "ring":
    case "skin":
    case "sphere":
    case "stone":
    case "strap":
    case "strut":
    case "sweep":
    case "torus":
    case "track":
    case "tube":
    default:
      return shape;
  }
}
