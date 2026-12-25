import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeDrape,
  IAutoMovieModelShapeStrap,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import type { IModelForm } from "../model-form/IModelForm";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { invertFrame } from "../model-runtime/invertFrame";
import { planarCentroid } from "../planar-area/planarCentroid";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion";
import { addScaled, dot, normalize, subtract } from "../vectors/vector3";
import type { IWrapPlane } from "./IWrapPlane";
import type { IWrapSection } from "./IWrapSection";
import { sectionSlab } from "./sectionSlab";

/**
 * Cut a part by the plane of a shape that lies round it.
 *
 * One convex solid is cut as it is. Several solids, and a solid with hollows, give the
 * outline of all their corners within `half` of the plane, across whose hollows the shape is spanned.
 * So does a flat strap, which needs its room over its whole width.
 *
 * @reference [CGAL](https://github.com/CGAL/cgal): the dual points of halfplanes, their
 * principle alone
 * @param size The room that the shape keeps from the part, half of what it covers across the plane,
 *   and whether it is flat there.
 */
export function wrapSection(
  shape: (IAutoMovieModelShapeStrap & IAutoMovieModelShapeStrap.IInPlane) | IAutoMovieModelShapeDrape,
  part: (id: string) => IModelPlacement,
  anchor: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
  { margin, half, flat }: { readonly margin: number; readonly half: number; readonly flat: boolean },
): IWrapSection {
  const plane: IAutoMovieTransform = anchor(shape.plane);
  const placed: IModelPlacement = part(shape.round);
  const local: IAutoMovieTransform = invertFrame(plane);
  const frames: readonly IAutoMovieTransform[] =
    placed.forms.map((form) =>
      compose(local, compose(placed.frame, form.frame)),
    );
  const only: IModelForm | undefined = placed.forms.length === 1
    ? placed.forms[0]
    : undefined;
  const hull = !flat && only?.solid?.kind === "hull"
    ? only.solid.hull
    : undefined;
  // Support across a whole width also needs the edges cut by its two side planes.
  const slab: IAutoMovieVector3[] = hull && shape.type === "strap"
    ? []
    : placed.forms.flatMap((form, i) => sectionSlab(form, frames[i]!, half));
  const { origin, flanks } = hull ? cutHull(hull, frames[0]!) : cutOutline();
  // Planar dual of CGAL 172aae39f218 Convex_hull_3/include/CGAL/Convex_hull_3/dual/
  // halfspace_intersection_with_constructions_3.h:113-132 and
  // Convex_hull_3/test/Convex_hull_3/test_halfspace_intersections.cpp:31-71.
  // Each translated face n.p <= h contributes the dual point n/h.
  const dual: IWrapPlane[] = [];
  for (const { normal: n, offset } of flanks) {
    const h: number = offset + margin - dot(n, origin);
    if (h <= 0)
      throw new RangeError("The wrapping cut has no resolved interior");
    dual.push({ x: n.x / h, z: n.z / h, normal: n, height: h });
  }
  // Use dual points only for the order. Intersect the original planes
  // to avoid rounding an exact tangent through two reciprocals.
  const faces: IWrapPlane[] = prepareVertices("x", "z")(dual);
  const normals: IAutoMovieVector3[] = [];
  const ring: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < faces.length; ++i) {
    const { normal: a, height: ha } = faces[(i + faces.length -
      1) %
      faces.length]!;
    const { normal: b, height: hb } = faces[i]!;
    const det: number = a.x * b.z - a.z * b.x;
    if (det <= 0)
      throw new RangeError("The wrapping planes do not close a convex cut");
    ring.push({
      x: origin.x + (ha * b.z - hb * a.z) / det,
      y: 0,
      z: origin.z + (hb * a.x - ha * b.x) / det,
    });
    normals.push(normalize({ x: b.x, y: 0, z: b.z }));
  }
  const [x, z, area] = planarCentroid(ring, "x", "z");
  // Planar polygon centroid area sum can overflow binary64 to Infinity.
  if (area <= 0 || area === Infinity)
    throw new RangeError("The wrapping section has no usable area");
  return {
    plane,
    ring,
    normals,
    center: { x, y: 0, z },
    slab,
    direction,
    project,
  };

  // The 3D supporting planes are offset before they are cut, so a tilted flank
  // clears the full radius. This is a mitered envelope, including at corners.
  function cutHull(
    { faces, vertices, centre }: IAutoMoviePhysicalHullFaces.IHull, frame: IAutoMovieTransform,
  ): { origin: IAutoMovieVector3; flanks: IFlank[] } {
    const point: (v: IAutoMovieVector3) => IAutoMovieVector3 =
      preparePoint({ position: frame.translation, rotation: frame.rotation });
    const pole: IAutoMovieVector3 = point(centre);
    let low: IAutoMovieVector3 = pole;
    let high: IAutoMovieVector3 = pole;
    for (const vertex of vertices) {
      const v: IAutoMovieVector3 = point(vertex);
      if (v.y < low.y) low = v;
      if (v.y > high.y) high = v;
    }
    if (low.y >= 0 || high.y <= 0)
      throw new RangeError(`Move the wrapping plane through the interior of ${shape.round}`);
    // A convex combination of the interior pole and the opposite extreme
    // gives a strict interior origin on the cut. Work in its XZ plane.
    const end: IAutoMovieVector3 = pole.y > 0 ? low : high;
    const inside: IAutoMovieVector3 = addScaled(
      pole,
      subtract(end, pole),
      pole.y / (pole.y - end.y),
    );
    inside.y = 0;
    return {
      origin: inside,
      flanks: faces.map(({ normal, offset }): IFlank => {
        const n: IAutoMovieVector3 = rotateVector(frame.rotation, normal);
        return { normal: n, offset: offset + dot(n, frame.translation) };
      }),
    };
  }

  function cutOutline(): { origin: IAutoMovieVector3; flanks: IFlank[] } {
    const outline: IAutoMovieVector3[] = prepareVertices("x", "z")(slab);
    if (outline.length < 3)
      throw new RangeError(`Move the wrapping plane through ${shape.round}, which has no cut there`);
    const [middleX, middleZ] = planarCentroid(outline, "x", "z");
    return {
      origin: { x: middleX, y: 0, z: middleZ },
      flanks: outline.map((a, i): IFlank => {
        const b: IAutoMovieVector3 = outline[(i + 1) % outline.length]!;
        const normal: IAutoMovieVector3 = normalize({
          x: b.z - a.z,
          y: 0,
          z: a.x - b.x,
        });
        return { normal, offset: normal.x * a.x + normal.z * a.z };
      }),
    };
  }

  function project(p: IAutoMovieVector3): IAutoMovieVector3 {
    const v: IAutoMovieVector3 = rotateVector(
      local.rotation,
      subtract(p, plane.translation),
    );
    return { x: v.x, y: 0, z: v.z };
  }

  function direction(axis: IAutoMovieVector3): IAutoMovieVector3 | null {
    const v: IAutoMovieVector3 = rotateVector(local.rotation, axis);
    return v.x === 0 && v.z === 0 ? null : normalize({ x: v.x, y: 0, z: v.z });
  }
}

/** A plane that bounds the cut: the points with `normal . p <= offset`. */
interface IFlank {
  readonly normal: IAutoMovieVector3;
  readonly offset: number;
}
