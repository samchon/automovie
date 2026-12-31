import {
  AutoMovieGeometryPlanarIntersectionOperations,
  AutoMovieGeometryConvexHullOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolidCylinder,
  IAutoMovieRigSolidGround,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISitePlace } from "./ISitePlace";
import { cutConvex } from "./cutConvex";
import { turnUpTo } from "./turnUpTo";

/** Least corners of a round rim. */
const RIM: number = 8;

/** Corners of each side of a box, by the signs of its axes. */
const SIDES: readonly (readonly IAutoMovieVector3[])[] = ([["x", "y", "z"], ["y", "z", "x"], ["z", "x", "y"]] as const).flatMap(
  ([out, one, two]) =>
    [-1, 1].map((sign) =>
      ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(
        ([a, b]): IAutoMovieVector3 => ({
          x: 0,
          y: 0,
          z: 0,
          [out]: sign,
          [one]: a,
          [two]: b,
        }),
      ),
    ),
);

/**
 * List the convex parts of one side of a contact that can lie lowest over a plane, in the
 * axes of that plane: points, edges and flat faces.
 *
 * A round body lies on the plane below its middle, so a ball is one point and a capsule or
 * a round line is an edge, each lowered by its radius. A cylinder is the line of its lowest
 * places, and the whole rim where it stands on one end. A ground is drawn in triangles.
 *
 * @param plane A frame in the world with its `+Y` toward this side.
 * @param around Places in the world over which a ground is asked.
 * @param tolerance Metres up to which two heights count as one.
 */
export function listSurfaceShapes(
  { at, site, solid }: ISitePlace,
  plane: IAutoMovieRigidTransform,
  around: readonly IAutoMovieVector3[],
  tolerance: number,
): readonly (readonly IAutoMovieVector3[])[] {
  const enter: (place: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareLocalPoint(plane);
  const from = (
    frame: IAutoMovieRigidTransform,
    shapes: readonly (readonly IAutoMovieVector3[])[],
    lower: number = 0,
  ): readonly (readonly IAutoMovieVector3[])[] => {
    const leave: (place: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(frame);
    return shapes.map((shape) =>
      shape.map((corner) => {
        const { x, y, z }: IAutoMovieVector3 = enter(leave(corner));
        return { x, y: y - lower, z };
      }),
    );
  };

  if (!solid) {
    const surface: IAutoMovieRigSurface = site?.surface ?? { type: "point" };
    if (surface.type === "patch") return from(at, cutConvex(surface.outline));
    if (surface.type !== "line") return from(at, [[{ x: 0, y: 0, z: 0 }]]);
    const { points, closed, radius } = surface;
    return from(
      at,
      points.slice(closed ? 0 : 1).map((point, index) => [
        closed ? points.at(index - 1)! : points[index]!,
        point,
      ]),
      radius,
    );
  }
  const { shape } = solid;
  if (shape.kind === "terrain")
    return drawGround(shape, around, tolerance).map((
    face,
  ) => face.map(enter));

  const frame: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(solid.at)(
    shape.transform,
  );
  if (shape.kind === "sphere")
    return from(frame, [[{ x: 0, y: 0, z: 0 }]], shape.radius);
  if (shape.kind === "capsule")
    return from(frame, [[{ x: 0, y: -shape.halfLength, z: 0 }, { x: 0, y: shape.halfLength, z: 0 }]], shape.radius);
  if (shape.kind === "box") {
    const { x, y, z }: IAutoMovieVector3 = shape.halfExtents;
    return from(
      frame,
      SIDES.map((side) =>
        side.map((corner) => ({
          x: x * corner.x,
          y: y * corner.y,
          z: z * corner.z,
        })),
      ),
    );
  }
  if (shape.kind === "hull")
    return from(frame, (shape.hull ?? AutoMovieGeometryConvexHullOperations.buildPhysicalHullFaces(shape.points, false)).faces.map((
    { loop },
  ) => loop));
  if (shape.kind === "cylinder")
    return [lowerCylinder(shape, enter(frame.position), AutoMovieGeometryRigidTransform.prepareLocalDirection(plane)(AutoMovieGeometryRigidTransform.prepareDirection(frame)({ x: 0, y: 1, z: 0 })), tolerance)];
  const { positions, indices } = shape;
  return from(
    frame,
    Array.from({ length: indices.length / 3 }, (_, face) =>
      [0, 1, 2].map((corner) => {
        const first: number = 3 * indices[3 * face + corner]!;
        return {
          x: positions[first]!,
          y: positions[first + 1]!,
          z: positions[first + 2]!,
        };
      }),
    ),
  );
}

/** The lowest places of a cylinder: an edge, or the rim of the end on which it stands. */
function lowerCylinder(
  { radius, halfLength }: IAutoMovieRigSolidCylinder,
  middle: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  tolerance: number,
): readonly IAutoMovieVector3[] {
  const lean: number = Math.sqrt(axis.x * axis.x + axis.z * axis.z);
  if (2 * radius * lean > tolerance) {
    const down: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      { x: axis.y * axis.x, y: axis.y * axis.y - 1, z: axis.y * axis.z },
      radius / lean,
    );
    return [-halfLength, halfLength].map((along) =>
      AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.addScaled(middle, axis, along), down),
    );
  }
  // A corner of the rim lies on the circle, and its edges leave it by less than the tolerance.
  const count: number = Math.max(
    RIM,
    Math.ceil((2 * Math.PI) / Math.sqrt((8 * tolerance) / radius)),
  );
  const turn = turnUpTo(axis);
  const lowest: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    middle,
    axis,
    axis.y > 0 ? -halfLength : halfLength,
  );
  return Array.from({ length: count }, (_, index) => {
    const angle: number = (2 * Math.PI * index) / count;
    return AutoMovieGeometryVector3.add(
      lowest,
      AutoMovieGeometryQuaternion.rotateVector(turn, {
        x: radius * AutoMovieGeometryMath.cos(angle),
        y: 0,
        z: radius * AutoMovieGeometryMath.sin(angle),
      }),
    );
  });
}

/**
 * Draw a ground in triangles, in the world.
 *
 * Only the part below the asked places is drawn where the boundary has no hollow and no
 * hole lies there. Else the whole ground is.
 */
function drawGround(
  { ground: { rule, boundary, holes } }: IAutoMovieRigSolidGround,
  around: readonly IAutoMovieVector3[],
  tolerance: number,
): readonly (readonly IAutoMovieVector3[])[] {
  const [left, right]: readonly [number, number] = [
    Math.min(...around.map(({ x }) => x)) - tolerance,
    Math.max(...around.map(({ x }) => x)) + tolerance,
  ];
  const [near, far]: readonly [number, number] = [
    Math.min(...around.map(({ z }) => z)) - tolerance,
    Math.max(...around.map(({ z }) => z)) + tolerance,
  ];
  const lay = (
    ring: readonly { readonly x: number; readonly z: number }[],
  ): IAutoMovieVector3[] => ring.map(({ x, z }) => ({ x, y: 0, z }));
  const open: boolean = holes.every((hole) =>
    hole.every(({ x }) => x < left) || hole.every(({ x }) => x > right) || hole.every((
      { z },
    ) => z < near) || hole.every((
      { z },
    ) => z > far));
  const part = open && cutConvex(boundary).length === 1
    ? AutoMovieGeometryPlanarIntersectionOperations.intersectConvexPolygons(
        boundary.map(({ x, z }) => [x, z] as const),
        [
          [left, near],
          [right, near],
          [right, far],
          [left, far],
        ],
      )
    : null;
  if (part?.success && part.value.length < 3) return [];
  const { value: drawn } = AutoMovieGeometryPrimitiveMeshingOperations.tessellateSurface({
    id: "ground",
    kind: "ground",
    height: rule,
    polygon: part?.success
      ? part.value.map(([x, z]) => ({ x, y: 0, z }))
      : lay(boundary),
    holes: part?.success ? [] : holes.map(lay),
  });
  if (!drawn) return [];
  const { positions, indices } = drawn;
  return Array.from({ length: indices.length / 3 }, (_, face) =>
    [0, 1, 2].map((corner) => {
      const first: number = 3 * indices[3 * face + corner]!;
      return {
        x: positions[first]!,
        y: positions[first + 1]!,
        z: positions[first + 2]!,
      };
    }),
  );
}
