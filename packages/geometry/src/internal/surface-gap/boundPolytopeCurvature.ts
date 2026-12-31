import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { cross } from "../vectors/tuple3/cross";
import { dot } from "../vectors/tuple3/dot";
import { norm } from "../vectors/tuple3/norm";
import { scale } from "../vectors/tuple3/scale";
import { sub } from "../vectors/tuple3/sub";
import type { ISurfaceGapCurvature } from "./ISurfaceGapCurvature";
import type { ISurfaceGapShares } from "./ISurfaceGapShares";
import { SURFACE_CURVATURE_ROOM } from "./SURFACE_CURVATURE_ROOM";
import { clipShares } from "./clipShares";
import { leastOnWay } from "./leastOnWay";

const WHOLE: ISurfaceGapShares = { from: 0, to: 1 };

/**
 * Tell which faces, edges and corners of a convex core can be the nearest along a way.
 *
 * Space outside of a polytope falls into the places nearest to each of its faces, edges and corners. Planes
 * alone part them: through each edge one square to either face beside it, and at each end of an edge one
 * square to it. The height of the centre over a plane is linear in the share, so each part of the way ends at
 * a quotient, and one pass over the edges finds them all.
 *
 * A centre beside the way, and the rounding, change each height by a known length. A feature can be the nearest where its heights are
 * not below that length under 0, and certainly is where they are above it.
 *
 * The faces count as they are declared. Their corners can lie off them, as where faces were merged, and
 * the planes are then turned by as much.
 *
 * The centre stays outside while it is farther from all features than that length, for on its way in it would come to one.
 *
 * @param from Centre at the begin, from the origin of the core.
 * @param to Centre at the end, from the same origin.
 * @param beside Metres by which the centre may lie beside the straight way.
 * @returns The features in no order, or `null` where the centre can come to the core.
 */
export function boundPolytopeCurvature(
  { count, starts, loops, faces, radius, turnError = 0 }: ISeparationCore,
  corners: Float64Array,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  beside: number,
): readonly ISurfaceGapCurvature[] | null {
  const cornerOf = (vertex: number): Float64Array => corners.subarray(3 * vertex, 3 * vertex + 3);
  let extent: number = 0;
  for (let vertex: number = 0; vertex < count; ++vertex) extent = Math.max(extent, norm(cornerOf(vertex)));
  /** No corner is farther from the centre of the ball than this. */
  const span: number = Math.max(norm(from), norm(to)) + extent;
  /** How far a stored corner can lie off its true place. */
  const noise: number = SURFACE_CURVATURE_ROOM * extent + turnError;
  const room: number = beside + SURFACE_CURVATURE_ROOM * span + turnError;
  const round: number = radius > 0 ? (1 + 2 * Number.EPSILON) / radius : Infinity;

  const parts: IPart[] = [];
  const ends: Map<number, IPart> = new Map();
  const edges: Map<number, IEdge> = new Map();
  const facets: number = starts.length - 1;
  /** A single face has two sides and nothing within. */
  let isOutside: boolean = facets < 3;
  /** Whether each edge has its length and both of its faces. Otherwise a plane is missing, and nothing is certain to be alone. */
  let isWhole: boolean = true;
  if (count === 1 || (count === 2 && addEdge(0, 1) === null)) endAt(0);
  for (let f: number = 0; f < facets; ++f) {
    const normal: Float64Array = faces.subarray(4 * f, 4 * f + 3);
    const loop: Int32Array = loops.subarray(starts[f], starts[f + 1]);
    let [lowest, highest]: [number, number] = [Infinity, -Infinity];
    for (const vertex of loop) {
      const height: number = dot(normal, cornerOf(vertex));
      lowest = Math.min(lowest, height);
      highest = Math.max(highest, height);
    }
    const lift: number = Math.max(0, highest - lowest - 2 * noise);
    const [begin, end]: [number, number] = [dot(normal, from) - highest, dot(normal, to) - highest];
    if (begin > room) isOutside = true;
    const face: IPart = add({
      type: "face", across: 0, along: 0, axis: null,
      least: (shares) => Math.min(heightAt(shares.from), heightAt(shares.to)),
    });
    cut(face, begin, end, room);
    for (const [i, a] of loop.entries()) {
      const edge: IEdge | null = addEdge(a, loop[(i + 1) % loop.length]!);
      if (edge === null) {
        // A box without an extent has several corners in one place.
        endAt(a);
        isWhole = false;
        continue;
      }
      ++edge.sides;
      const [start, away]: [Float64Array, AutoMovieVector3Tuple] = [cornerOf(a), edge.way];
      // Seen from outside the loop runs counter-clockwise, so the face lies to the left of its edge.
      const inward: AutoMovieVector3Tuple = cross(normal, edge.first === a ? away : scale(away, -1));
      let turned: number = edge.turned;
      if (lift > 0) {
        let width: number = 0;
        for (const vertex of loop) width = Math.max(width, dot(inward, sub(cornerOf(vertex), start)));
        turned += lift / width;
      }
      const [near, far]: [number, number] = [dot(inward, sub(from, start)), dot(inward, sub(to, start))];
      cut(face, near, far, room + turned * span);
      cut(edge.part, -near, -far, room + turned * span);
    }

    function heightAt(share: number): number {
      return begin + share * (end - begin);
    }
  }
  if (!isOutside) return null;

  // Merged faces can leave an edge without its twin.
  for (const { sides } of edges.values()) if (facets > 0 && sides !== 2) isWhole = false;
  const curvatures: ISurfaceGapCurvature[] = [];
  for (const { possible, sure, least, type, across, along, axis } of parts) {
    if (possible === null) continue;
    if (least(possible) <= room) return null;
    curvatures.push({ type, ...possible, sure: isWhole ? sure : null, across, along, axis, change: 0 });
  }
  return curvatures.length > 0 ? curvatures : null;

  function add(part: Pick<IPart, "type" | "across" | "along" | "axis" | "least">): IPart {
    const added: IPart = { ...part, possible: WHOLE, sure: WHOLE };
    parts.push(added);
    return added;
  }

  function endAt(vertex: number): IPart {
    const known: IPart | undefined = ends.get(vertex);
    if (known) return known;
    const place: Float64Array = cornerOf(vertex);
    const [begin, end]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [sub(from, place), sub(to, place)];
    const corner: IPart = add({
      type: "corner", across: round, along: round, axis: null, least: (shares) => leastOnWay(begin, end, shares),
    });
    ends.set(vertex, corner);
    return corner;
  }

  /** The edge between two corners, or `null` where both are one place. */
  function addEdge(a: number, b: number): IEdge | null {
    const [first, last]: [number, number] = a < b ? [a, b] : [b, a];
    const key: number = first * count + last;
    const known: IEdge | undefined = edges.get(key);
    if (known) return known;
    const start: Float64Array = cornerOf(first);
    const whole: AutoMovieVector3Tuple = sub(cornerOf(last), start);
    const length: number = norm(whole);
    if (length === 0) return null;
    const way: AutoMovieVector3Tuple = scale(whole, 1 / length);
    const [begin, end]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [sub(from, start), sub(to, start)];
    const [near, far]: [number, number] = [dot(way, begin), dot(way, end)];
    const [across, beyond]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
      sub(begin, scale(way, near)),
      sub(end, scale(way, far)),
    ];
    const part: IPart = add({
      type: "edge", across: round, along: 0, axis: { x: way[0], y: way[1], z: way[2] },
      least: (shares) => leastOnWay(across, beyond, shares),
    });
    const edge: IEdge = { part, first, way, turned: (2 * noise) / length, sides: 0 };
    const off: number = room + edge.turned * span;
    cut(part, near, far, off);
    cut(part, length - near, length - far, off);
    cut(endAt(first), -near, -far, off);
    cut(endAt(last), near - length, far - length, off);
    edges.set(key, edge);
    return edge;
  }
}

/** Keep the shares of a feature on the upper side of a plane that is known up to a length. */
function cut(part: IPart, begin: number, end: number, off: number): void {
  part.possible = clipShares(part.possible, begin + off, end + off);
  part.sure = clipShares(part.sure, begin - off, end - off);
}

/** One feature and what the planes cut so far have left of the way. */
interface IPart extends Pick<ISurfaceGapCurvature, "type" | "across" | "along" | "axis"> {
  /** The least distance of the centre between two shares, metres. */
  readonly least: (shares: ISurfaceGapShares) => number;
  possible: ISurfaceGapShares | null;
  sure: ISurfaceGapShares | null;
}

interface IEdge {
  readonly part: IPart;
  /** Corner at which `way` begins. */
  readonly first: number;
  /** Unit direction along it. */
  readonly way: AutoMovieVector3Tuple;
  /** Radians by which that direction can be off. */
  readonly turned: number;
  /** How many faces have it. */
  sides: number;
}
