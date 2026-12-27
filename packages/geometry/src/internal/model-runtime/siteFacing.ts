import type {
  IAutoMovieModelPlaceSurface,
  IAutoMovieModelSite,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { preparePhysicalShapeNearestQuery } from "../physical-shape/query/preparePhysicalShapeNearestQuery";
import { tessellate } from "../primitive-meshing/tessellate";
import { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";
import { compose, facing } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion";
import {
  add,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";

/**
 * Lay a flat patch over the faces of a part that look one way.
 *
 * It lies at their middle by area and looks their mean way by area. Its outline is the
 * hull of their corners seen from there. A face on which another form of the part lies is
 * inside it and does not count.
 *
 * @param site The frame of the site in the space of the forms' placement.
 */
export function siteFacing(
  { direction = {
    x: 0,
    y: 1,
    z: 0,
  }, within }: IAutoMovieModelSite.IFacing, site: IAutoMovieTransform,
  placement: IAutoMovieTransform, forms: readonly IModelForm[],
): IAutoMovieModelPlaceSurface.IPatch {
  if (within <= 0 || within > 90)
    throw new RangeError("Expected an angle above 0 and at most 90 degrees");
  if (!length(direction))
    throw new RangeError("Expected a direction of some length");
  const toward: IAutoMovieVector3 = normalize(
    rotateVector(site.rotation, direction),
  );
  const least: number = cosBinary64(within * Math.PI / 180);
  const placed = forms.map((form) => {
    const frame: IAutoMovieTransform = compose(placement, form.frame);
    return {
      frame,
      points: cornersOf(form, frame),
      nearest: form.solid && preparePhysicalShapeNearestQuery(form.solid)({ position: frame.translation, rotation: frame.rotation }),
    };
  });
  const near: number = placeWeldDistance(
    placed.flatMap(({ points }) => points),
  );
  const corners: IAutoMovieVector3[] = [];
  let area: number = 0;
  let centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let normal: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [index, { frame, points }] of placed.entries()) {
    // A mirrored form turns its faces inside out.
    const side: number = Math.sign(
      frame.scale.x * frame.scale.y * frame.scale.z,
    );
    for (let i: number = 0; i < points.length; i += 3) {
      const [a, b, c] = [points[i]!, points[i + 1]!, points[i + 2]!];
      const out: IAutoMovieVector3 = scale(
        cross(subtract(b, a), subtract(c, a)),
        side / 2,
      );
      const size: number = length(out);
      if (!size || dot(out, toward) < least * size) continue;
      const middle: IAutoMovieVector3 = scale(add(add(a, b), c), 1 / 3);
      if (
        placed.some(({ nearest }, other) => other !== index && nearest && nearest(middle, middle).distance <= near)
      )
        continue;
      area += size;
      centre = add(centre, scale(middle, size));
      normal = add(normal, out);
      corners.push(a, b, c);
    }
  }
  if (!area)
    throw new RangeError(`No face of the part lies within ${within} degrees of the direction`);
  if (length(normal) < CANCELLED * area)
    throw new RangeError("The faces look away from each other, so together they look no way");
  const own: IAutoMovieVector3 = rotateVector(site.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
  // The site's `+X` turns the patch unless it runs along the way that this looks.
  const laid: IAutoMovieTransform = facing(
    scale(centre, 1 / area),
    normal,
    length(cross(own, normalize(normal))) > weldDistance(1)
      ? own
      : rotateVector(site.rotation, { x: 0, y: 0, z: 1 }),
  );
  const seen = prepareRelative({
    position: laid.translation,
    rotation: laid.rotation,
  });
  const still = { x: 0, y: 0, z: 0, w: 1 };
  return {
    type: "patch",
    frame: prepareRelative({ position: site.translation, rotation: site.rotation })(
      { position: laid.translation, rotation: laid.rotation }),
    outline: prepareVertices("x", "z")(corners.map((position) => seen({ position, rotation: still }).position))
      .map(({ x, z }) => ({ x, z })),
  };
}

/** The corners of the drawn triangles of a form, three by three. */
function cornersOf(
  { geometry }: IModelForm,
  frame: IAutoMovieTransform,
): IAutoMovieVector3[] {
  if (geometry.type !== "mesh" && geometry.type !== "primitive")
    throw new RangeError("A part without faces of its own looks no way");
  const { positions, indices } = geometry.type === "mesh"
    ? geometry.mesh
    : tessellate(geometry.shape);
  return Array.from(
    { length: indices?.length ?? positions.length / 3 },
    (_, i) => {
      const j: number = 3 * (indices?.[i] ?? i);
      return add(
        frame.translation,
        rotateVector(frame.rotation, {
          x: positions[j]! * frame.scale.x,
          y: positions[j + 1]! * frame.scale.y,
          z: positions[j + 2]! * frame.scale.z,
        }),
      );
    },
  );
}

/** Share of their whole area that the faces must look one way with, as a closed band does not. */
const CANCELLED: number = 0.1;
