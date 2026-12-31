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
  surfaces?: ISurfaceShapes,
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
    if (surface.type === "patch") return from(at, (surfaces?.parts ?? cutConvex)(surface.outline));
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
    return drawGround(shape, around, tolerance, surfaces).map((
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

/** A cached whole-ground triangle with its horizontal extent. */
interface IGroundFace {
  readonly face: readonly IAutoMovieVector3[];
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Prepared convexity, hole boxes and lazy whole-ground triangulation for one ground solid. */
interface IGroundCache {
  readonly convex: boolean;
  readonly boundary2d: readonly (readonly [number, number])[] | null;
  readonly holeBounds: readonly {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }[];
  whole?: readonly IGroundFace[];
}

/** Local geometry only. The pose and the region occupied on the ground vary per reading. */
export interface ISurfaceShapes {
  readonly parts: typeof cutConvex;
  readonly terrain: typeof groundCacheOf;
}

/** Share local patch decomposition and terrain data within one contact reader or course. */
export function prepareSurfaceShapes(): ISurfaceShapes {
  const patches = new Map<Parameters<typeof cutConvex>[0], ReturnType<typeof cutConvex>>();
  const grounds = new Map<IAutoMovieRigSolidGround["ground"], IGroundCache>();
  return {
    parts: (outline) => {
      let parts = patches.get(outline);
      if (!parts) patches.set(outline, parts = cutConvex(outline));
      return parts;
    },
    terrain: (ground) => {
      let prepared = grounds.get(ground);
      if (!prepared) grounds.set(ground, prepared = groundCacheOf(ground));
      return prepared;
    },
  };
}

function groundCacheOf(ground: IAutoMovieRigSolidGround["ground"]): IGroundCache {
  const convex: boolean = cutConvex(ground.boundary).length === 1;
  const holeBounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }[] = [];
  for (const hole of ground.holes) {
    if (hole.length === 0) continue;
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    for (const { x, z } of hole) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    holeBounds.push({ minX, maxX, minZ, maxZ });
  }
  const entry: IGroundCache = {
    convex,
    boundary2d: convex ? ground.boundary.map(({ x, z }) => [x, z] as const) : null,
    holeBounds,
  };
  return entry;
}

/**
 * Draw a ground in triangles, in the world.
 *
 * Only the part below the asked places is drawn where the boundary has no hollow and no
 * hole lies there. Else the whole ground is tessellated once and filtered to the asked region.
 */
function drawGround(
  { ground }: IAutoMovieRigSolidGround,
  around: readonly IAutoMovieVector3[],
  tolerance: number,
  surfaces?: ISurfaceShapes,
): readonly (readonly IAutoMovieVector3[])[] {
  const { rule, boundary, holes } = ground;
  let minAx: number = Infinity;
  let maxAx: number = -Infinity;
  let minAz: number = Infinity;
  let maxAz: number = -Infinity;
  for (const { x, z } of around) {
    if (x < minAx) minAx = x;
    if (x > maxAx) maxAx = x;
    if (z < minAz) minAz = z;
    if (z > maxAz) maxAz = z;
  }
  const left: number = minAx - tolerance;
  const right: number = maxAx + tolerance;
  const near: number = minAz - tolerance;
  const far: number = maxAz + tolerance;
  const cache: IGroundCache = (surfaces?.terrain ?? groundCacheOf)(ground);
  const open: boolean = cache.holeBounds.every(
    (box) => box.maxX < left || box.minX > right || box.maxZ < near || box.minZ > far,
  );
  const part = around.length && open && cache.convex
    ? AutoMovieGeometryPlanarIntersectionOperations.intersectConvexPolygons(
        cache.boundary2d!,
        [
          [left, near],
          [right, near],
          [right, far],
          [left, far],
        ],
      )
    : null;
  if (part?.success) {
    if (part.value.length < 3) return [];
    const { value: drawn } = AutoMovieGeometryPrimitiveMeshingOperations.tessellateSurface({
      id: "ground",
      kind: "ground",
      height: rule,
      polygon: part.value.map(([x, z]) => ({ x, y: 0, z })),
      holes: [],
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
  if (cache.whole === undefined) {
    const lay = (
      ring: readonly { readonly x: number; readonly z: number }[],
    ): IAutoMovieVector3[] => ring.map(({ x, z }) => ({ x, y: 0, z }));
    const { value: drawn } = AutoMovieGeometryPrimitiveMeshingOperations.tessellateSurface({
      id: "ground",
      kind: "ground",
      height: rule,
      polygon: lay(boundary),
      holes: holes.map(lay),
    });
    if (!drawn) {
      cache.whole = [];
      return [];
    }
    const { positions, indices } = drawn;
    const whole: IGroundFace[] = [];
    for (let face: number = 0; face < indices.length / 3; ++face) {
      const i0: number = 3 * indices[3 * face]!;
      const i1: number = 3 * indices[3 * face + 1]!;
      const i2: number = 3 * indices[3 * face + 2]!;
      const p0: IAutoMovieVector3 = { x: positions[i0]!, y: positions[i0 + 1]!, z: positions[i0 + 2]! };
      const p1: IAutoMovieVector3 = { x: positions[i1]!, y: positions[i1 + 1]!, z: positions[i1 + 2]! };
      const p2: IAutoMovieVector3 = { x: positions[i2]!, y: positions[i2 + 1]!, z: positions[i2 + 2]! };
      whole.push({
        face: [p0, p1, p2],
        minX: Math.min(p0.x, p1.x, p2.x),
        maxX: Math.max(p0.x, p1.x, p2.x),
        minZ: Math.min(p0.z, p1.z, p2.z),
        maxZ: Math.max(p0.z, p1.z, p2.z),
      });
    }
    cache.whole = whole;
  }
  if (around.length === 0) return cache.whole.map(({ face }) => face);
  const faces: (readonly IAutoMovieVector3[])[] = [];
  for (const item of cache.whole)
    if (item.maxX >= left && item.minX <= right && item.maxZ >= near && item.minZ <= far)
      faces.push(item.face);
  return faces;
}
