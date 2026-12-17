import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelShape,
  IAutoMovieModelShapeLoft,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLocalPoint } from "../../rigid-transforms/rigidTransform/prepareLocalPoint";

/**
 * A shape with every anchor among its points replaced by the anchor's origin in
 * the part's frame; the same object when it has none.
 *
 * Follows `Plane.to_local_coords` of build123d `fce780c8c0`
 * (`src/build123d/geometry.py`).
 *
 * @param frame The part's frame in the model.
 * @param place Reads an anchor's origin in the model.
 */
export function settleModelShape<Shape extends IAutoMovieModelShape>(
  shape: Shape,
  frame: IAutoMovieRigidTransform,
  place: (anchor: IAutoMovieModelAnchor) => IAutoMovieVector3,
): Shape {
  if (listModelShapeAnchors(shape).length === 0) return shape;
  const local: (world: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareLocalPoint(frame);
  return replace(
    shape,
    (anchor: IAutoMovieModelAnchor): IAutoMovieVector3 => local(place(anchor)),
  ) as Shape;
}

/** The anchors among a shape's points, in their order. */
export function listModelShapeAnchors(
  shape: IAutoMovieModelShape,
): IAutoMovieModelAnchor[] {
  const anchors: IAutoMovieModelAnchor[] = [];
  replace(shape, (anchor: IAutoMovieModelAnchor): IAutoMovieVector3 => {
    anchors.push(anchor);
    return { x: 0, y: 0, z: 0 };
  });
  return anchors;
}

function replace(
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
    default:
      return shape;
  }
}
