import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLoose,
  IAutoMovieRigLooseMatter,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { reachOf } from "../mass-leading/reachOf";
import { looseLinks } from "./looseLinks";

/**
 * Estimate the greatest distance between two places of a loose part when it hangs drawn out, with its
 * thickness, metres.
 *
 * Two points are never farther apart than the way along the matter between them. That way is at
 * most twice the longest one from a single point. Matter that gives way is drawn out by its own
 * weight and by that of the parts that lie on it.
 *
 * It is no bound of a run. A force, a contact, a swing or something else that hangs on the matter can draw it
 * out farther, and nobody knows them beforehand. So `findReached` measures the finished run, and `widenReaches`
 * lets the reach grow to hold what it shows.
 *
 * @param gravity Metres per second squared, without its direction.
 */
export function drawnReach(
  passes: Pick<IPasses, "boundReach" | "prepareClearance">,
  rig: IAutoMovieResolvedRig,
  part: number,
  gravity: number,
): number {
  const loose: IAutoMovieRigLoose = rig.rig.loose![part]!;
  if (loose.type === "joints") {
    const reaches: readonly number[] = looseLinks(rig, part).map((link) => {
      const { parent, last } = rig.links[link]!;
      return reachOf(
        passes,
        rig,
        parent,
        Array.from({ length: last - link + 1 }, (_, index) => link + index),
      );
    });
    return 2 * Math.max(0, ...reaches);
  }
  const places: readonly IAutoMovieVector3[] = placesOf(loose);
  const { edges, thickness, stretch, weight } = readMatter(loose, places);
  const longest: number = loose.type === "cord"
    ? longestOnCord(places, loose.closed)
    : longestFromZero(places, edges);
  const { carries = [] } = loose;
  const load: number = carries.reduce(
    (sum, { mass = 0 }) => sum + mass,
    weight,
  );
  // Matter without any width where it hangs is bounded by nothing.
  const strain: number = stretch === null
    ? 0
    : stretch > 0
      ? (load * gravity) / stretch
      : Infinity;
  return (
    (longest === 0 ? 0 : 2 * longest * (1 + strain)) +
    Math.max(thickness, ...carries.map(({ reach = 0 }) => 2 * reach))
  );
}

/** Longest shortest-path distance from point 0 along a cord in O(N) without graph relaxation. */
function longestOnCord(
  places: readonly IAutoMovieVector3[],
  closed: boolean,
): number {
  const n: number = places.length;
  if (n <= 1) return 0;
  const prefix: Float64Array = new Float64Array(n);
  for (let i: number = 1; i < n; ++i)
    prefix[i] = prefix[i - 1]! + AutoMovieGeometryVector3.distance(places[i - 1]!, places[i]!);
  if (!closed) return prefix[n - 1]!;
  const total: number = prefix[n - 1]! + AutoMovieGeometryVector3.distance(places[n - 1]!, places[0]!);
  let longest: number = 0;
  for (let i: number = 1; i < n; ++i) {
    const forward: number = prefix[i]!;
    const backward: number = total - forward;
    const dist: number = forward < backward ? forward : backward;
    if (dist > longest) longest = dist;
  }
  return longest;
}

/** Longest shortest-path distance from point 0 on an undirected mesh via Dijkstra with precomputed edge lengths. */
function longestFromZero(
  places: readonly IAutoMovieVector3[],
  edges: readonly (readonly [number, number])[],
): number {
  const n: number = places.length;
  if (n <= 1) return 0;
  const adjTo: number[][] = Array.from({ length: n }, (): number[] => []);
  const adjLen: number[][] = Array.from({ length: n }, (): number[] => []);
  const seen: Set<number> = new Set();
  for (let i: number = 0; i < edges.length; ++i) {
    const [a, b] = edges[i]!;
    if (a === b) continue;
    const key: number = a < b ? a * n + b : b * n + a;
    if (seen.has(key)) continue;
    seen.add(key);
    const len: number = AutoMovieGeometryVector3.distance(places[a]!, places[b]!);
    adjTo[a]!.push(b);
    adjLen[a]!.push(len);
    adjTo[b]!.push(a);
    adjLen[b]!.push(len);
  }
  const dist: Float64Array = new Float64Array(n).fill(Infinity);
  dist[0] = 0;
  const heapNode: number[] = [0];
  const heapDist: number[] = [0];
  while (heapNode.length > 0) {
    const u: number = heapNode[0]!;
    const d: number = heapDist[0]!;
    const lastNode: number = heapNode.pop()!;
    const lastDist: number = heapDist.pop()!;
    if (heapNode.length > 0) {
      let i: number = 0;
      const half: number = heapNode.length >>> 1;
      while (i < half) {
        let child: number = (i << 1) + 1;
        const right: number = child + 1;
        if (right < heapNode.length && heapDist[right]! < heapDist[child]!)
          child = right;
        if (lastDist <= heapDist[child]!) break;
        heapNode[i] = heapNode[child]!;
        heapDist[i] = heapDist[child]!;
        i = child;
      }
      heapNode[i] = lastNode;
      heapDist[i] = lastDist;
    }
    if (d > dist[u]!) continue;
    const neighbors: number[] = adjTo[u]!;
    const lengths: number[] = adjLen[u]!;
    for (let k: number = 0; k < neighbors.length; ++k) {
      const v: number = neighbors[k]!;
      const next: number = d + lengths[k]!;
      if (next < dist[v]!) {
        dist[v] = next;
        let i: number = heapNode.length;
        heapNode.push(v);
        heapDist.push(next);
        while (i > 0) {
          const parent: number = (i - 1) >>> 1;
          if (heapDist[parent]! <= next) break;
          heapNode[i] = heapNode[parent]!;
          heapDist[i] = heapDist[parent]!;
          i = parent;
        }
        heapNode[i] = v;
        heapDist[i] = next;
      }
    }
  }
  let longest: number = 0;
  for (let i: number = 0; i < n; ++i)
    if (dist[i]! > longest) longest = dist[i]!;
  return longest;
}

/** What of a part of points bounds its reach. */
interface IDrawn {
  readonly edges: readonly (readonly [number, number])[];

  /** Metres of its matter beyond its points on both sides together. */
  readonly thickness: number;

  /** Newtons for each unit of strain over its whole width, or `null` when it cannot be stretched. */
  readonly stretch: number | null;

  /** Kilograms, no less than it has. */
  readonly weight: number;
}

function readMatter(
  loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>,
  places: readonly IAutoMovieVector3[],
): IDrawn {
  const far = (a: number, b: number): number => AutoMovieGeometryVector3.distance(
    places[a]!,
    places[b]!,
  );
  if (loose.type === "cord") {
    const { closed, radius, stretch, density } = loose;
    const edges = places.flatMap(
      (_, point): readonly (readonly [number, number])[] =>
        point + 1 < places.length
          ? [[point, point + 1]]
          : closed && point > 0
            ? [[point, 0]]
            : [],
    );
    return {
      edges,
      thickness: 2 * radius,
      stretch,
      weight: density * edges.reduce((sum, [a, b]) => sum + far(a, b), 0),
    };
  }
  const size: 3 | 4 = loose.type === "sheet" ? 3 : 4;
  const cells: Uint32Array = loose.type === "sheet"
    ? loose.triangles
    : loose.tetrahedra;
  const edges: (readonly [number, number])[] = [];
  for (let cell: number = 0; cell < cells.length; cell += size)
    for (let one: number = 0; one < size; ++one)
      for (
      let other: number = one +
      1;
      other < size;
      ++other
    )
      edges.push([cells[cell + one]!, cells[cell + other]!]);
  const area = (a: number, b: number, c: number): number =>
    AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.cross(
        AutoMovieGeometryVector3.subtract(places[b]!, places[a]!),
        AutoMovieGeometryVector3.subtract(places[c]!, places[a]!),
      ),
    ) / 2;
  if (loose.type === "sheet") {
    const { thickness, density, stretch, across } = loose;
    let weight: number = 0;
    let narrowest: number = Infinity;
    for (let cell: number = 0; cell < cells.length; cell += 3) {
      const [a, b, c] = [cells[cell]!, cells[cell + 1]!, cells[cell + 2]!];
      weight += density * area(a, b, c);
      narrowest = Math.min(narrowest, far(a, b), far(b, c), far(c, a));
    }
    const weakest: number | null =
      stretch === null
        ? (across ?? null)
        : across === undefined || across === null
          ? stretch
          : Math.min(stretch, across);
    // At worst its whole weight hangs on the side of one triangle.
    return {
      edges,
      thickness,
      stretch: weakest === null || narrowest === Infinity
        ? null
        : weakest * narrowest,
      weight,
    };
  }
  let weight: number = 0;
  let narrowest: number = Infinity;
  for (let cell: number = 0; cell < cells.length; cell += 4) {
    const [a, b, c, d] = [
      cells[cell]!,
      cells[cell + 1]!,
      cells[cell + 2]!,
      cells[cell + 3]!,
    ];
    const edge = (point: number): IAutoMovieVector3 => AutoMovieGeometryVector3.subtract(
      places[point]!,
      places[a]!,
    );
    weight +=
      (loose.density *
      Math.abs(AutoMovieGeometryVector3.dot(edge(b), AutoMovieGeometryVector3.cross(edge(c), edge(d))))) / 6;
    narrowest =
      Math.min(narrowest, area(a, b, c), area(a, b, d), area(a, c, d), area(b, c, d));
  }
  return {
    edges,
    thickness: 0,
    stretch: narrowest === Infinity ? null : loose.stiffness * narrowest,
    weight,
  };
}

function placesOf(
  { rest }: IAutoMovieRigLooseMatter,
): readonly IAutoMovieVector3[] {
  return Array.from({ length: rest.length / 3 }, (_, point) => ({
    x: rest[3 * point]!,
    y: rest[3 * point + 1]!,
    z: rest[3 * point + 2]!,
  }));
}
