import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigSolidCylinder,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPhysicalShapeHull } from "../convex-hull/physical-hull/readPhysicalShapeHull";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ISeparationCore } from "./ISeparationCore";
import { SEPARATION_BOX_LOOPS } from "./SEPARATION_BOX_LOOPS";
import { assembleSeparationCore } from "./assembleSeparationCore";
import { prepareSeparationHull } from "./prepareSeparationHull";
import { prepareSeparationRound } from "./prepareSeparationRound";

/**
 * Prepare a shape once, in the frame of the bone that carries it.
 *
 * A hull whose points span no volume is the face, the line or the point that they do span.
 */
export function prepareSeparationCore(
  shape: IAutoMoviePhysicalShape | IAutoMovieRigSolidCylinder,
): ISeparationCore {
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint(
    shape.transform,
  );
  if (shape.kind === "cylinder")
    return prepareSeparationRound(
      [-shape.halfLength, shape.halfLength].map((y) => place({ x: 0, y, z: 0 })),
      rotateVector(shape.transform.rotation, { x: 0, y: 1, z: 0 }), shape.radius, 0,
    );
  if (shape.kind === "sphere")
    return assembleSeparationCore(shape.transform, [{ x: 0, y: 0, z: 0 }], [], [], shape.radius);
  if (shape.kind === "capsule")
    return assembleSeparationCore(shape.transform, shape.halfLength > 0
      ? [{ x: 0, y: -shape.halfLength, z: 0 }, { x: 0, y: shape.halfLength, z: 0 }]
      : [{ x: 0, y: 0, z: 0 }], [], [], shape.radius);
  if (shape.kind === "box") {
    const { x, y, z } = shape.halfExtents;
    const corners: IAutoMovieVector3[] = [];
    for (let i: number = 0; i < 8; ++i)
      corners.push({ x: i & 1 ? x : -x, y: i & 2 ? y : -y, z: i & 4 ? z : -z });
    return assembleSeparationCore(
      shape.transform,
      corners,
      SEPARATION_BOX_LOOPS,
      SEPARATION_BOX_LOOPS.map((_, face) => {
        const sign: number = face % 2 ? -1 : 1;
        return {
          x: face < 2 ? sign : 0,
          y: face >> 1 === 1 ? sign : 0,
          z: face > 3 ? sign : 0,
        };
      }),
      0,
    );
  }
  const hull = readPhysicalShapeHull(shape);
  if (hull.faces.length === 0)
    return prepareSeparationHull(shape.points.map(place), 0);
  const { vertices } = hull;
  // A face's corners are the hull's vertices. A copied hull keeps their
  // coordinates and not their identity; index vertices once in O(V).
  const vertexKey = (x: number, y: number, z: number): string =>
    `${x === 0 ? 0 : x},${y === 0 ? 0 : y},${z === 0 ? 0 : z}`;
  const vertexIndex: Map<string, number> = new Map();
  for (let i: number = 0; i < vertices.length; ++i) {
    const v: IAutoMovieVector3 = vertices[i]!;
    const key: string = vertexKey(v.x, v.y, v.z);
    if (!vertexIndex.has(key)) vertexIndex.set(key, i);
  }
  const loops: number[][] = hull.faces.map(({ loop }) =>
    loop.map(
      (corner) => vertexIndex.get(vertexKey(corner.x, corner.y, corner.z)) ?? -1,
    ),
  );
  return assembleSeparationCore(
    shape.transform,
    vertices,
    loops,
    hull.faces.map(({ normal }) => normal),
    0,
  );
}
