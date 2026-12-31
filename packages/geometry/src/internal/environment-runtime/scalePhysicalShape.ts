import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";

const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Apply a positive local scale to a physical collision shape in its owner's local axes.
 *
 * Preserves analytic primitives whenever the scale commutes with the shape's local axes,
 * and encloses stretched round sections with tangent polygons otherwise.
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
      ...(shape.affineCapsule ? { affineCapsule: {
        a: scalePoint(shape.affineCapsule.a),
        b: scalePoint(shape.affineCapsule.b),
        radii: scalePoint(shape.affineCapsule.radii),
        excess: sx * shape.affineCapsule.excess,
      } } : {}),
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
      ...(identityRotation && shape.affineCapsule ? { affineCapsule: {
        a: scalePoint(localToOwner(shape.affineCapsule.a)),
        b: scalePoint(localToOwner(shape.affineCapsule.b)),
        radii: scalePoint(shape.affineCapsule.radii),
        excess: Math.max(sx, sy, sz) * shape.affineCapsule.excess,
      } } : {}),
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
  // Intersect consecutive tangent lines to a unit semicircle and sweep
  // each vertex around the axis with a circumscribed polygon. Both
  // secant factors together give sec(pi / count) squared minus one relative
  // excess in support, also after a linear map by duality. A capsule
  // adds its exact axis segment to this enclosing ball.
  const count = 32;
  const half = Math.PI / count;
  const secant = 1 / cosBinary64(half);
  const points: IAutoMovieVector3[] = [];
  const h = shape.kind === "capsule" ? shape.halfLength : 0;
  // Reserve rounding room before scaling. The same allowance bounds the
  // difference between separately placed tangent vertices and endpoints.
  const p = shape.transform.position;
  const pad = weldDistance(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z), h + shape.radius));
  const radius = shape.radius + pad;
  const ring = Array.from({ length: count }, (_, j) => {
    const turn = (2 * j + 1) * half;
    return { x: cosBinary64(turn), z: sinBinary64(turn) };
  });
  for (let i = 0; i < count / 2; ++i) {
    const angle = (2 * i + 1) * half;
    const y = radius * secant * cosBinary64(angle) + (i < count / 4 ? h : -h);
    const r = radius * secant * secant * sinBinary64(angle);
    for (const { x, z } of ring)
      points.push(scalePoint(localToOwner({ x: r * x, y, z: r * z })));
  }
  const radii = scalePoint({ x: shape.radius, y: shape.radius, z: shape.radius });
  const a = scalePoint(localToOwner({ x: 0, y: -h, z: 0 }));
  const b = scalePoint(localToOwner({ x: 0, y: h, z: 0 }));
  return {
    id: shape.id, material: shape.material, kind: "hull", transform: IDENTITY_FRAME, points,
    affineCapsule: {
      a, b, radii,
      excess: Math.max(sx, sy, sz) * (radius * secant * secant - shape.radius + pad),
    },
  };
}
