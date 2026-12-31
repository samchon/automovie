import {
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieSurfacePlace,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A direction of the site or of a solid below which it does not move along an axis. */
const SQUARE = 1e-6;

/**
 * The metres of a place whose numbers are shares of its surface. A share counts the way from
 * the site to where the surface ends along the axis of the site, on the side of its sign. A
 * place in metres is returned as it is.
 *
 * @param solid The solid that the surface names, in the frame of the site, or `null`.
 * @returns `null` where the surface has no end that way, so that it has no share.
 */
export function metresOfShare(
  surface: IAutoMovieRigSurface,
  solid: IAutoMovieRigSolid | null,
  place: IAutoMovieSurfacePlace,
): IAutoMovieSurfacePlace | null {
  const { along, across = 0, unit } = place;
  if (unit !== "share") return place;
  // Only `along` counts on a line.
  const aside: number = surface.type === "line" ? 0 : across;
  const first: number | null = scaled(along, 1, 0);
  const second: number | null = scaled(aside, 0, 1);
  return first === null || second === null ? null : { along: first, across: second };

  function scaled(share: number, x: number, z: number): number | null {
    if (share === 0) return 0;
    const sign: number = share > 0 ? 1 : -1;
    const end: number | null = endOf(sign * x, sign * z);
    return end === null ? null : share * end;
  }

  /** Metres from the site to where the surface ends along a unit direction of its plane. */
  function endOf(x: number, z: number): number | null {
    if (surface.type === "line") return lineEnd(surface, x);
    if (surface.type === "patch")
      return ringEnd(surface.outline.map((one) => ({ x: one.x, y: one.z })), x, z);
    if (surface.type !== "solid" || solid === null) return null;
    if (solid.kind === "box") {
      const origin: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareLocalPoint(solid.transform)({ x: 0, y: 0, z: 0 });
      const way: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareLocalDirection(solid.transform)({ x, y: 0, z });
      let end: number = Infinity;
      for (const axis of ["x", "y", "z"] as const) {
        if (Math.abs(way[axis]) <= SQUARE) continue;
        const half: number = way[axis] > 0 ? solid.halfExtents[axis] : -solid.halfExtents[axis];
        end = Math.min(end, Math.max(0, (half - origin[axis]) / way[axis]));
      }
      return end < Infinity ? end : null;
    }
    if (solid.kind !== "cylinder" && solid.kind !== "capsule") return null;
    const { position } = solid.transform;
    const axis: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(solid.transform)({ x: 0, y: 1, z: 0 });
    if (solid.kind === "cylinder" && Math.abs(Math.abs(axis.y) - 1) <= SQUARE) {
      // A flat end is a plane up to its rim.
      const dot: number = x * position.x + z * position.z;
      const inside: number = solid.radius * solid.radius - position.x * position.x - position.z * position.z;
      return Math.max(0, dot + Math.sqrt(Math.max(0, dot * dot + inside)));
    }
    // The side goes on around, so only a way with a part along the axis ends.
    const part: number = x * axis.x + z * axis.z;
    if (Math.abs(part) <= SQUARE) return null;
    const height: number = -AutoMovieGeometryVector3.dot(position, axis);
    return Math.max(0, (part > 0 ? solid.halfLength - height : solid.halfLength + height) / Math.abs(part));
  }
}

/** Metres along an open line from its point nearest to the site to the end toward a sign. */
function lineEnd(
  { points, closed }: Extract<IAutoMovieRigSurface, { readonly type: "line" }>,
  sign: number,
): number | null {
  if (closed) return null;
  let total: number = 0;
  let from: number = 0;
  let nearest: number = Infinity;
  for (let index: number = 1; index < points.length; ++index) {
    const begin: IAutoMovieVector3 = points[index - 1]!;
    const step: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(points[index]!, begin);
    const length: number = AutoMovieGeometryVector3.length(step);
    if (length === 0) continue;
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(step, 1 / length);
    const at: number = Math.min(length, Math.max(0, -AutoMovieGeometryVector3.dot(begin, way)));
    const distance: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(begin, way, at));
    if (distance < nearest) {
      nearest = distance;
      from = total + at;
    }
    total += length;
  }
  return sign > 0 ? Math.max(0, total - from) : from;
}

/** Metres from the origin of an outline to where a ray along a unit direction first leaves it. */
function ringEnd(ring: readonly IAutoMovieVector2[], x: number, z: number): number {
  const crossings: number[] = [];
  ring.forEach((from, index) => {
    const to: IAutoMovieVector2 = ring[(index + 1) % ring.length]!;
    const [u, v]: readonly [number, number] = [to.x - from.x, to.y - from.y];
    const turn: number = x * v - z * u;
    if (turn === 0) return;
    const way: number = (from.x * v - from.y * u) / turn;
    const edge: number = (from.x * z - from.y * x) / turn;
    if (way > 0 && edge >= -SQUARE && edge <= 1 + SQUARE) crossings.push(way);
  });
  crossings.sort((a, b) => a - b);
  let end: number = 0;
  for (const next of crossings) {
    const middle: number = end + (next - end) / 2;
    if (AutoMovieGeometryPlanarGeometry.placeInRing({ x: middle * x, y: middle * z }, ring) < 0) break;
    end = next;
  }
  return end;
}
