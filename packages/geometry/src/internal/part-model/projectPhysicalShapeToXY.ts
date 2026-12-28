import type {
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3";
import type { IProjectedPhysicalShape } from "./IProjectedPhysicalShape";

/** Sides of the polygon about a circle. It passes the circle by at most 0.87 % of the radius. */
const CIRCLE_SIDES: number = 24;

/** Circumscribed regular polygon secant `1 / cos(pi / CIRCLE_SIDES)`. */
const ROUND_SECANT: number = 1 / cosBinary64(Math.PI / CIRCLE_SIDES);

/** Reusable planar convex hull projector over `{ x, y }` vertices. */
const HULL_XY = prepareVertices("x", "y");

/** Unit circumscribed polygon directions (`[cos, sin] / cos(pi / CIRCLE_SIDES)`). */
const ROUND_UNIT_RING: readonly (readonly [number, number])[] = (() => {
  const turn: Float64Array = new Float64Array(2);
  const ring: (readonly [number, number])[] = [];
  for (let i: number = 0; i < CIRCLE_SIDES; ++i) {
    writeSineCosine((2 * Math.PI * i) / CIRCLE_SIDES, turn, 0);
    ring.push([ROUND_SECANT * turn[1]!, ROUND_SECANT * turn[0]!]);
  }
  return ring;
})();

/**
 * Project a placed solid along `+Z` of a frame onto its XY plane, with its extent along `Z`.
 *
 * Boxes and hulls project exactly. A round silhouette becomes the polygon about it, so that
 * a passage beside it is never stated wider than it is. When `window` is supplied and the
 * solid's outward bounds miss the depth or plan window, an empty ring is returned with the
 * exact Z extent and no planar hull is built.
 *
 * @param toFrame The space in which the shape stands to the frame of the plane.
 */
export function projectPhysicalShapeToXY(
  shape: IAutoMoviePhysicalShape,
  toFrame: IAutoMovieTransform,
  window?: {
    readonly near?: number;
    readonly far?: number;
    readonly left: number;
    readonly right: number;
    readonly bottom: number;
    readonly top: number;
  },
): IProjectedPhysicalShape {
  const { transform } = shape;
  const { translation, rotation }: IAutoMovieTransform = compose(
    toFrame,
    of(transform.position, transform.rotation),
  );
  const reach: number =
    shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;
  const rawCorners: readonly IAutoMovieVector3[] = corners(shape);
  const centers: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(rawCorners.length);
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < rawCorners.length; ++i) {
    const pt: IAutoMovieVector3 = add(translation, rotateVector(rotation, rawCorners[i]!));
    centers[i] = pt;
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
    if (pt.z < minZ) minZ = pt.z;
    if (pt.z > maxZ) maxZ = pt.z;
  }
  const near: number = minZ - reach;
  const far: number = maxZ + reach;
  const pad: number = reach === 0 ? 0 : reach * ROUND_SECANT;
  const left: number = minX - pad;
  const right: number = maxX + pad;
  const bottom: number = minY - pad;
  const top: number = maxY + pad;
  if (window !== undefined) {
    if (
      (window.far !== undefined && near >= window.far) ||
      (window.near !== undefined && far <= window.near) ||
      right <= window.left ||
      left >= window.right ||
      top <= window.bottom ||
      bottom >= window.top
    )
      return { ring: [], near, far, left, right, bottom, top };
  }
  // A fixed blocker can miss the depth interval in every pose of a moving door.
  let outline: IAutoMovieVector2[] | undefined;
  return {
    get ring() {
      outline ??= project();
      return outline;
    },
    near, far, left, right, bottom, top,
  };

  function project(): IAutoMovieVector2[] {
    if (shape.kind === "sphere") {
      if (!(reach > 0)) return [];
      const cx: number = centers[0]!.x;
      const cy: number = centers[0]!.y;
      const ring: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(
        ROUND_UNIT_RING.length,
      );
      for (let i: number = 0; i < ROUND_UNIT_RING.length; ++i) {
        const [ux, uy] = ROUND_UNIT_RING[i]!;
        ring[i] = { x: cx + reach * ux, y: cy + reach * uy };
      }
      return ring;
    }
    return HULL_XY(reach === 0 ? centers.map(flat) : round());
  }

  function round(): IAutoMovieVector2[] {
    const points: IAutoMovieVector2[] = [];
    for (let i: number = 0; i < ROUND_UNIT_RING.length; ++i) {
      const [ux, uy] = ROUND_UNIT_RING[i]!;
      const dx: number = reach * ux;
      const dy: number = reach * uy;
      for (const { x, y } of centers)
        points.push({ x: x + dx, y: y + dy });
    }
    return points;
  }
}

function flat({ x, y }: IAutoMovieVector3): IAutoMovieVector2 {
  return { x, y };
}

/** The points whose hull, grown by the radius of the shape, is the shape. */
function corners(shape: IAutoMoviePhysicalShape): readonly IAutoMovieVector3[] {
  switch (shape.kind) {
    case "sphere":
      return [{ x: 0, y: 0, z: 0 }];
    case "capsule":
      return [-1, 1].map((side) => ({ x: 0, y: side * shape.halfLength, z: 0 }));
    case "box": {
      const { x, y, z } = shape.halfExtents;
      return [-x, x].flatMap((a) =>
        [-y, y].flatMap((b) => [-z, z].map((c) => ({ x: a, y: b, z: c }))),
      );
    }
    case "hull":
      return shape.points;
  }
}
