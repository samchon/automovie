import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";

const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const INV_SQRT2: number = Math.SQRT1_2;
const INV_SQRT3: number = 1 / Math.sqrt(3);

const SPHERE_DIRECTIONS: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 },
  { x: INV_SQRT2, y: INV_SQRT2, z: 0 }, { x: INV_SQRT2, y: -INV_SQRT2, z: 0 },
  { x: -INV_SQRT2, y: INV_SQRT2, z: 0 }, { x: -INV_SQRT2, y: -INV_SQRT2, z: 0 },
  { x: INV_SQRT2, y: 0, z: INV_SQRT2 }, { x: INV_SQRT2, y: 0, z: -INV_SQRT2 },
  { x: -INV_SQRT2, y: 0, z: INV_SQRT2 }, { x: -INV_SQRT2, y: 0, z: -INV_SQRT2 },
  { x: 0, y: INV_SQRT2, z: INV_SQRT2 }, { x: 0, y: INV_SQRT2, z: -INV_SQRT2 },
  { x: 0, y: -INV_SQRT2, z: INV_SQRT2 }, { x: 0, y: -INV_SQRT2, z: -INV_SQRT2 },
  { x: INV_SQRT3, y: INV_SQRT3, z: INV_SQRT3 }, { x: INV_SQRT3, y: INV_SQRT3, z: -INV_SQRT3 },
  { x: INV_SQRT3, y: -INV_SQRT3, z: INV_SQRT3 }, { x: INV_SQRT3, y: -INV_SQRT3, z: -INV_SQRT3 },
  { x: -INV_SQRT3, y: INV_SQRT3, z: INV_SQRT3 }, { x: -INV_SQRT3, y: INV_SQRT3, z: -INV_SQRT3 },
  { x: -INV_SQRT3, y: -INV_SQRT3, z: INV_SQRT3 }, { x: -INV_SQRT3, y: -INV_SQRT3, z: -INV_SQRT3 },
];

const RING_DIRECTIONS: readonly (readonly [number, number])[] = [
  [1, 0], [INV_SQRT2, INV_SQRT2], [0, 1], [-INV_SQRT2, INV_SQRT2],
  [-1, 0], [-INV_SQRT2, -INV_SQRT2], [0, -1], [INV_SQRT2, -INV_SQRT2],
];

/**
 * Apply a positive local scale to a physical collision shape in its owner's local axes.
 *
 * Preserves analytic primitives whenever the scale commutes with the shape's local axes,
 * and falls back to an exact-extrema convex hull otherwise.
 */
export function scalePhysicalShape(
  shape: IAutoMoviePhysicalShape,
  scale: IAutoMovieVector3,
): IAutoMoviePhysicalShape {
  const { x: sx, y: sy, z: sz }: IAutoMovieVector3 = scale;
  if (sx === 1 && sy === 1 && sz === 1) return shape;
  const scalePoint = (p: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: p.x * sx,
    y: p.y * sy,
    z: p.z * sz,
  });
  const scaledTransform: IAutoMovieRigidTransform = {
    position: scalePoint(shape.transform.position),
    rotation: shape.transform.rotation,
  };
  if (sx === sy && sy === sz) {
    if (shape.kind === "box") {
      return {
        ...shape,
        transform: scaledTransform,
        halfExtents: {
          x: shape.halfExtents.x * sx,
          y: shape.halfExtents.y * sx,
          z: shape.halfExtents.z * sx,
        },
      };
    }
    if (shape.kind === "sphere") {
      return {
        ...shape,
        transform: scaledTransform,
        radius: shape.radius * sx,
      };
    }
    if (shape.kind === "capsule") {
      return {
        ...shape,
        transform: scaledTransform,
        radius: shape.radius * sx,
        halfLength: shape.halfLength * sx,
      };
    }
    return {
      id: shape.id,
      material: shape.material,
      kind: "hull",
      transform: scaledTransform,
      points: shape.points.map(scalePoint),
    };
  }

  const localToOwner: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePoint(shape.transform);
  const { x: rx, y: ry, z: rz } = shape.transform.rotation;
  const uprightRotation: boolean = rx === 0 && rz === 0;
  const identityRotation: boolean = uprightRotation && ry === 0;

  if (shape.kind === "hull") {
    return {
      id: shape.id,
      material: shape.material,
      kind: "hull",
      transform: IDENTITY_FRAME,
      points: shape.points.map((pt) => scalePoint(localToOwner(pt))),
    };
  }
  if (shape.kind === "box") {
    if (identityRotation || (sx === sz && uprightRotation)) {
      return {
        ...shape,
        transform: scaledTransform,
        halfExtents: {
          x: shape.halfExtents.x * sx,
          y: shape.halfExtents.y * sy,
          z: shape.halfExtents.z * sz,
        },
      };
    }
    const { x: hx, y: hy, z: hz }: IAutoMovieVector3 = shape.halfExtents;
    const corners: IAutoMovieVector3[] = [];
    for (const dx of [-hx, hx])
      for (const dy of [-hy, hy])
        for (const dz of [-hz, hz])
          corners.push(scalePoint(localToOwner({ x: dx, y: dy, z: dz })));
    return {
      id: shape.id,
      material: shape.material,
      kind: "hull",
      transform: IDENTITY_FRAME,
      points: corners,
    };
  }
  if (shape.kind === "capsule") {
    const r: number = shape.radius;
    const h: number = shape.halfLength;
    if (sx === sz && uprightRotation && (h + r) * sy >= r * sx) {
      return {
        ...shape,
        transform: scaledTransform,
        radius: r * sx,
        halfLength: h * sy + r * (sy - sx),
      };
    }
    const points: IAutoMovieVector3[] = [
      scalePoint(localToOwner({ x: 0, y: h + r, z: 0 })),
      scalePoint(localToOwner({ x: 0, y: -(h + r), z: 0 })),
    ];
    for (const [cx, cz] of RING_DIRECTIONS) {
      points.push(scalePoint(localToOwner({ x: cx * r, y: h, z: cz * r })));
      points.push(scalePoint(localToOwner({ x: cx * r, y: -h, z: cz * r })));
      points.push(
        scalePoint(
          localToOwner({ x: cx * r * INV_SQRT2, y: h + r * INV_SQRT2, z: cz * r * INV_SQRT2 }),
        ),
      );
      points.push(
        scalePoint(
          localToOwner({ x: cx * r * INV_SQRT2, y: -(h + r * INV_SQRT2), z: cz * r * INV_SQRT2 }),
        ),
      );
    }
    return {
      id: shape.id,
      material: shape.material,
      kind: "hull",
      transform: IDENTITY_FRAME,
      points,
    };
  }
  const r: number = shape.radius;
  if (sx === sz && sy > sx) {
    return {
      id: shape.id,
      material: shape.material,
      kind: "capsule",
      transform: { position: scaledTransform.position, rotation: IDENTITY_FRAME.rotation },
      radius: r * sx,
      halfLength: r * (sy - sx),
    };
  }
  return {
    id: shape.id,
    material: shape.material,
    kind: "hull",
    transform: IDENTITY_FRAME,
    points: SPHERE_DIRECTIONS.map((dir) =>
      scalePoint(localToOwner({ x: dir.x * r, y: dir.y * r, z: dir.z * r })),
    ),
  };
}
