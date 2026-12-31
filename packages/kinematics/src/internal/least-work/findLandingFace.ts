import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";

import type { ILandingFace } from "./ILandingFace";

/** Share of a size by which a place on a face or its normal may miss it by rounding. */
const NEAR: number = 1e-9;

const CENTRE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Find the face of a solid on which a point lies with a normal.
 *
 * Planes, boxes, balls, capsules, cylinders and level or even ground have such faces. A hull and a mesh name no
 * face for a point, and the normal of a height grid or of graded ground turns within its faces.
 *
 * @param point In the axes of the solid.
 * @param normal The outward unit normal there.
 * @param beyond A point behind the face, from which `ILandingFace.inner` is measured.
 * @returns `null` where no such face passes through the point.
 */
export function findLandingFace(
  solid: IAutoMovieRigSolid,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  beyond: IAutoMovieVector3,
): ILandingFace | null {
  const { hypot } = AutoMovieGeometryMath;
  if (solid.kind === "terrain") return findOnGround(solid.ground, point, normal);
  if (solid.kind === "box") {
    const { x, y, z } = solid.halfExtents;
    const half: readonly number[] = [x, y, z];
    const [at, behind, up]: readonly (readonly number[])[] = [point, beyond, normal].map(
      (one: IAutoMovieVector3): readonly number[] => [one.x, one.y, one.z],
    );
    const own: number = half.findIndex(
      (size: number, axis: number): boolean =>
        Math.abs(up![axis]!) > 1 - NEAR && meets(at![axis]! * Math.sign(up![axis]!), size),
    );
    if (own < 0) return null;
    const roomOf = (place: readonly number[]): number[] =>
      half.map((size: number, axis: number): number => (axis === own ? Infinity : size - Math.abs(place[axis]!)));
    return {
      margin: Math.min(...roomOf(at!)),
      inner: Math.min(half[own]! + behind![own]! * Math.sign(up![own]!), ...roomOf(behind!)),
    };
  }
  if (solid.kind === "hull" || solid.kind === "mesh") return null;

  const { radius } = solid;
  if (solid.kind === "sphere")
    return meets(hypot(point.x, point.y, point.z), radius)
      ? { round: { centre: CENTRE, radius, axis: false }, margin: Infinity, inner: Infinity }
      : null;
  const { halfLength } = solid;
  const high: number = Math.abs(point.y);
  const isBeside: boolean = Math.abs(normal.y) < NEAR && meets(hypot(point.x, point.z), radius);
  if (isBeside && high < halfLength)
    return {
      round: { centre: { x: 0, y: point.y, z: 0 }, radius, axis: true },
      margin: halfLength - high,
      inner: halfLength - Math.abs(beyond.y),
    };
  const side: number = Math.sign(point.y);
  if (solid.kind === "capsule")
    return high > halfLength && meets(hypot(point.x, high - halfLength, point.z), radius)
      ? {
          round: { centre: { x: 0, y: side * halfLength, z: 0 }, radius, axis: false },
          margin: high - halfLength,
          inner: Infinity,
        }
      : null;
  return Math.abs(normal.y) > 1 - NEAR && meets(high, halfLength)
    ? {
        margin: radius - hypot(point.x, point.z),
        inner: Math.min(halfLength + side * beyond.y, radius - hypot(beyond.x, beyond.z)),
      }
    : null;
}

function findOnGround(
  { rule, boundary, holes }: Extract<IAutoMovieRigSolid, { readonly kind: "terrain" }>["ground"],
  { x, y, z }: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): ILandingFace | null {
  if (rule.kind !== "constant" && rule.kind !== "plane") return null;
  const height: number = rule.kind === "constant"
    ? rule.value
    : rule.originHeight + rule.slopeX * x + rule.slopeZ * z;
  if (normal.y <= 0 || !meets(Math.abs(y - height) + 1, 1)) return null;
  let margin: number = Infinity;
  for (const ring of [boundary, ...holes])
    for (const [index, to] of ring.entries()) {
      const from = ring.at(index - 1)!;
      const [along, across]: readonly [number, number] = [to.x - from.x, to.z - from.z];
      const square: number = along * along + across * across;
      const share: number = square > 0
        ? Math.min(1, Math.max(0, ((x - from.x) * along + (z - from.z) * across) / square))
        : 0;
      margin = Math.min(
        margin,
        AutoMovieGeometryMath.hypot(x - from.x - share * along, z - from.z - share * across),
      );
    }
  // Nothing lies behind the face that the line could leave through.
  return { margin, inner: Infinity };
}

function meets(size: number, wanted: number): boolean {
  return Math.abs(size - wanted) <= NEAR * wanted;
}
