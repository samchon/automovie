import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { readLoftComposition } from "./readLoftComposition";
import { readLoftSolid } from "./readLoftSolid";

/** Surfaces closer than half a cell of the finer part are one skin to the mesh that is cut from them. */
const SAME_SKIN: number = 1 / 2;
/**
 * Sines of the angles at which two skins begin to cross and at which they only
 * cross, 10 and 20 degrees. ESTIMATE from the cells of the mesh: the skins part
 * from half a cell inside to half a cell outside over a band of one cell by the
 * sine. A share fades smoothly over six cells, at 10 degrees. Over fewer than
 * three, at 20 degrees, it is a step that follows the triangles.
 */
const CROSSING = { from: 0.17, to: 0.34 } as const;

/**
 * Settle which part draws the skin where several parts of a body trace it.
 *
 * A part keeps its whole share where it stands clear of the others, and none
 * where it lies inside another or closes an end there. On the skin in between
 * the share follows the ways along the surface to both, so the parts take turns
 * smoothly and none shows its rim. Skins that cross steeply leave no room for
 * that. There both keep their shares as wide as the round of their join.
 *
 * What a difference takes away is no part of the body and keeps its share.
 */
export function shareLoftSkin(tree: ILoftComposition): ILoftComposition {
  // A part and its reflection stand in the same surroundings.
  const known: Map<ILoftSolid, Float64Array> = new Map();
  const share = (
    node: ILoftComposition, radius: number, joins: ReadonlyMap<ILoftComposition.IPart, IJoin>, cutters: readonly ILoftComposition[],
  ): ILoftComposition => {
    if (node.type !== "part") return {
      ...node, children: node.children.map((child, i) => {
        if (node.type !== "union" && i > 0) return child;
        const inner: Map<ILoftComposition.IPart, IJoin> = new Map(joins);
        if (node.type === "union") node.children.forEach((other, k) => {
          if (k !== i)
            for (const [part, cut] of partsOf(other))
            inner.set(part, { width: node.radius, cutters: cut });
        });
        return share(child, node.radius, inner, node.type === "union" ? cutters : [...cutters, ...node.children.slice(1)]);
      }),
    };
    let holds: Float64Array | undefined = known.get(node.solid);
    if (!holds)
      known.set(node.solid, (holds = measureHolds(node, joins, radius, cutters)));
    return { ...node, holds };
  };
  return share(tree, 0, new Map(), []);
}

/** The round between two parts and what is taken away from the other one. */
interface IJoin {
  readonly width: number;
  readonly cutters: readonly ILoftComposition[];
}

/** The skin of another part that is closest to a point, in cells of the finer one of both. */
interface IBeside {
  /** Distance to it, or a distance within which there is none. */
  readonly far: number;
  readonly cell: number;
  /** Width of the join with it here. */
  readonly width: number;
}

/** Parts that add to a body, each with what is taken away from it. */
function partsOf(
  node: ILoftComposition, cutters: readonly ILoftComposition[] = [],
): [part: ILoftComposition.IPart, cutters: readonly ILoftComposition[]][] {
  if (node.type === "part") return [[node, cutters]];
  if (node.type === "union")
    return node.children.flatMap((child) => partsOf(child, cutters));
  return partsOf(node.children[0]!, [...cutters, ...node.children.slice(1)]);
}

function measureHolds(
  part: ILoftComposition.IPart, joins: ReadonlyMap<ILoftComposition.IPart, IJoin>, radius: number, cutters: readonly ILoftComposition[],
): Float64Array {
  const { solid, mirrored } = part;
  const { positions, charts, period } = solid;
  const count: number = positions.length / 3;
  const others: readonly IBeside[] = Array.from({ length: count }, (
    _,
    v,
  ): IBeside => {
    const [x, y, z] = [(mirrored ? -1 : 1) * positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
    const isCut = (by: readonly ILoftComposition[]): boolean => by.some((cut) => (readLoftComposition(cut, x, y, z, 1e-6)?.distance ?? 1) < 0);
    const bare: boolean = isCut(cutters);
    let best: IBeside | null = null;
    let open: IBeside = { far: solid.detail, cell: solid.detail, width: 0 };
    for (const [other, { width, cutters: cuts }] of joins) {
      const cell: number = Math.min(solid.detail, other.solid.detail);
      // Beyond the round of the join and one cell nothing depends on the distance.
      const limit: number = best ? best.far / best.cell * cell : Math.max(cell, width);
      const reading: ILoftSolidReading | null = readLoftSolid({ solid: other.solid, root: 0 }, other.mirrored ? -x : x, y, z, limit);
      // Two skins of which one is taken away here have no join.
      if (reading && reading.distance < limit)
        best = { far: reading.distance, cell, width: bare || isCut(cuts) ? 0 : width };
      else if (!best && limit > open.far) open = { far: limit, cell, width: 0 };
    }
    return best ?? open;
  });
  // The points that close the ends are the first and the last vertex.
  const last: number = charts[2 * (count - 1)]! - 1;
  const [start, end] = [
    !period && others[0]!.far < 0,
    !period && others[count - 1]!.far < 0,
  ];
  const closing: boolean[] = Array.from({ length: count }, (_, v) =>
    (start && charts[2 * v]! <= 0) || (end && charts[2 * v]! >= last));
  const links: ReturnType<typeof linkVertices> = linkVertices(solid);
  const clear: IWays = measureWays(
    links,
    (v) => !closing[v] && others[v]!.far > SAME_SKIN * others[v]!.cell,
  );
  const buried: IWays = measureWays(
    links,
    (v) => others[v]!.far < -SAME_SKIN * others[v]!.cell,
  );
  const ends: IWays = measureWays(links, (v) => closing[v]!);
  const ease = (t: number): number => (t >= 1
    ? 1
    : t <= 0
      ? 0
      : t * t * (3 - 2 * t));
  return Float64Array.from({ length: count }, (_, v) => {
    const [out, inside]: [number, number] = [clear.ways[v]!, buried.ways[v]!];
    // The round of a join is over at two radii from the end.
    const whole: number = ease(ends.ways[v]! / (2 * radius || 1));
    if (inside === Infinity) return whole;
    if (out === Infinity) return 0;
    // Skins that cross at an angle join by their round, and near it both keep
    // their shares. A skin that sinks slowly passes over into the other one.
    const band: number = out + inside;
    const sine: number = (others[clear.from[v]!]!.far - others[buried.from[v]!]!.far) / (band || 1);
    const { width } = others[v]!;
    const kept: number = width && ease((sine - CROSSING.from) / (CROSSING.to - CROSSING.from)) * (1 - ease(band / width - 1));
    return whole * (kept + (1 - kept) * ease(inside / (band || 1)));
  });
}

/** Shortest ways from every vertex, and the vertices that they lead to. */
interface IWays {
  readonly ways: Float64Array;
  readonly from: Int32Array;
}

/** Neighbours of every vertex and the ways to them. Vertices on one place are one. */
function linkVertices(
  { positions, triangles }: ILoftSolid,
): { same: Int32Array; links: Map<number, number>[] } {
  const places: Map<string, number> = new Map();
  const same: Int32Array = Int32Array.from(
    { length: positions.length / 3 },
    (_, v) => {
      const key: string = positions.subarray(3 * v, 3 * v + 3).join();
      const first: number | undefined = places.get(key);
      if (first === undefined) places.set(key, v);
      return first ?? v;
    },
  );
  const links: Map<number, number>[] = Array.from(same, () => new Map());
  for (let i = 0; i < triangles.length; ++i) {
    const [a, b] = [
      same[triangles[i]!]!,
      same[triangles[i % 3 === 2 ? i - 2 : i + 1]!]!,
    ];
    const way: number = Math.hypot(
      ...[0, 1, 2].map((k) => positions[3 * a + k]! - positions[3 * b + k]!),
    );
    links[a]!.set(b, way);
    links[b]!.set(a, way);
  }
  return { same, links };
}

/** Shortest way over the edges from every vertex to the nearest source (Dijkstra). */
function measureWays(
  { same, links }: ReturnType<typeof linkVertices>,
  source: (v: number) => boolean,
): IWays {
  const ways: Float64Array = new Float64Array(same.length).fill(Infinity);
  const from: Int32Array = Int32Array.from(same.keys());
  const heap: [way: number, v: number][] = [];
  const push = (way: number, v: number): void => {
    let i: number = heap.push([way, v]) - 1;
    for (let up = (i -
      1) >>
      1; i > 0 && heap[up]![0] > way; up = (i -
      1) >> 1) {
      [heap[i], heap[up]] = [heap[up]!, heap[i]!];
      i = up;
    }
  };
  const pop = (): [number, number] => {
    const top: [number, number] = heap[0]!;
    const tail: [number, number] = heap.pop()!;
    if (heap.length) {
      heap[0] = tail;
      for (let i = 0; ;) {
        let next: number = i;
        for (const child of [2 * i + 1, 2 * i + 2])
          if (
          child < heap.length &&
          heap[child]![0] < heap[next]![0]
        )
          next = child;
        if (next === i) break;
        [heap[i], heap[next]] = [heap[next]!, heap[i]!];
        i = next;
      }
    }
    return top;
  };
  same.forEach((first, v) => {
    if (ways[first] === 0 || !source(v)) return;
    ways[first] = 0;
    from[first] = v;
    push(0, first);
  });
  while (heap.length) {
    const [way, v] = pop();
    if (way > ways[v]!) continue;
    for (const [next, step] of links[v]!) {
      if (way + step >= ways[next]!) continue;
      ways[next] = way + step;
      from[next] = from[v]!;
      push(way + step, next);
    }
  }
  return {
    ways: ways.map((_, v) => ways[same[v]!]!),
    from: from.map((_, v) => from[same[v]!]!),
  };
}
