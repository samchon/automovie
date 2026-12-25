import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { enterLoftFrame } from "./enterLoftFrame";
import { isSameLoftFrame } from "./isSameLoftFrame";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { measureLoftFold } from "./measureLoftFold";
import { readLoftComposition } from "./readLoftComposition";
import { readLoftSolid } from "./readLoftSolid";
import { reflectLoftFrame } from "./reflectLoftFrame";
import { turnLoftFrame } from "./turnLoftFrame";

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
 * Settle which part draws the skin where several parts of a body trace it, and
 * how wide they may join there.
 *
 * A part keeps its whole share where it stands clear of the others, and none
 * where it lies inside another or closes an end there. On the skin in between
 * the share follows the ways along the surface to both, so the parts take turns
 * smoothly and none shows its rim. Skins that cross steeply leave no room for
 * that. There both keep their shares as wide as the round of their join.
 *
 * The round of a join reaches half as far as the radius of the smallest fold
 * beside it, as in the local blend of Bernhardt and others (Implicit Blending
 * Revisited, Computer Graphics Forum 29(2), 2010). A wide join then does not fill
 * a fold that lies near it. Raised details need no such care, since a join only
 * adds to a body.
 *
 * What a difference takes away is no part of the body and keeps its share.
 *
 * @param symmetric The composition is its own reflection across x = 0.
 * @reference [Implicit Blending Revisited](https://webhome.cs.uvic.ca/~blob/publications/ibr.pdf): the reach of a blend from the radius of the small details beside it
 */
export function shareLoftSkin(tree: ILoftComposition, symmetric: boolean = false): ILoftComposition {
  const known: { part: ILoftComposition.IPart; settled: ISettled }[] = [];
  const share = (
    node: ILoftComposition, radius: number, joins: ReadonlyMap<ILoftComposition.IPart, IJoin>, cutters: readonly ILoftComposition[],
  ): ILoftComposition => {
    if (node.type !== "part") return {
      ...node, children: node.children.map((child, i) => {
        if (node.type !== "union" && i > 0) return child;
        const inner: Map<ILoftComposition.IPart, IJoin> = new Map(joins);
        if (node.type === "union") node.children.forEach((other, k) => {
          if (k !== i) for (const [part, cut] of partsOf(other)) inner.set(part, { width: node.radius, cutters: cut });
        });
        return share(child, node.radius, inner, node.type === "union" ? cutters : [...cutters, ...node.children.slice(1)]);
      }),
    };
    // A part and its reflection in a symmetric body stand in the same surroundings.
    const twin: ILoftFrame | null = symmetric ? reflectLoftFrame(node.frame) : null;
    const settled: ISettled =
      known.find(({ part }) => twin && part.solid === node.solid && isSameLoftFrame(part.frame, twin))?.settled
        ?? settleSkin(node, joins, radius, cutters);
    known.push({ part: node, settled });
    return { ...node, ...settled };
  };
  return share(tree, 0, new Map(), []);
}

type ISettled = Required<Pick<ILoftComposition.IPart, "holds" | "folds">>;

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
  /** Widest active join within reach of this vertex, for fold narrowing. */
  readonly fold: number;
}

/** Parts that add to a body, each with what is taken away from it. */
function partsOf(
  node: ILoftComposition, cutters: readonly ILoftComposition[] = [],
): [part: ILoftComposition.IPart, cutters: readonly ILoftComposition[]][] {
  if (node.type === "part") return [[node, cutters]];
  if (node.type === "union") return node.children.flatMap((child) => partsOf(child, cutters));
  return partsOf(node.children[0]!, [...cutters, ...node.children.slice(1)]);
}

function worldBoxOf(part: ILoftComposition.IPart): readonly [number, number, number, number, number, number] {
  const b: Float64Array = part.solid.bounds;
  if (!part.frame) return [b[0]!, b[1]!, b[2]!, b[3]!, b[4]!, b[5]!];
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let k: number = 0; k < 8; ++k) {
    const [wx, wy, wz] = leaveLoftFrame(
      part.frame,
      b[k & 1 ? 3 : 0]!,
      b[k & 2 ? 4 : 1]!,
      b[k & 4 ? 5 : 2]!,
    );
    if (wx < minX) minX = wx;
    if (wx > maxX) maxX = wx;
    if (wy < minY) minY = wy;
    if (wy > maxY) maxY = wy;
    if (wz < minZ) minZ = wz;
    if (wz > maxZ) maxZ = wz;
  }
  return [minX, minY, minZ, maxX, maxY, maxZ];
}

function settleSkin(
  part: ILoftComposition.IPart, joins: ReadonlyMap<ILoftComposition.IPart, IJoin>, radius: number, cutters: readonly ILoftComposition[],
): ISettled {
  const { solid, frame } = part;
  const { positions, normals, charts, period } = solid;
  const count: number = positions.length / 3;
  const selfBox = worldBoxOf(part);
  // Pre-filter joins by world-AABB overlap and cache an exterior middle point
  // per candidate so readLoftSolid uses O(log N) ray crossing instead of full
  // solid-angle summation.
  let baseOpen: IBeside = { far: solid.detail, cell: solid.detail, width: 0, fold: 0 };
  const nearJoins: {
    readonly other: ILoftComposition.IPart;
    readonly query: {
      readonly solid: ILoftSolid;
      readonly root: number;
      readonly middle: { readonly x: number; readonly y: number; readonly z: number; readonly turns: number };
      hint?: number;
    };
    readonly box: readonly [number, number, number, number, number, number];
    readonly cell: number;
    readonly width: number;
    readonly cuts: readonly ILoftComposition[];
  }[] = [];
  for (const [other, { width, cutters: cuts }] of joins) {
    const cell: number = Math.min(solid.detail, other.solid.detail);
    const span: number = Math.max(cell, width);
    if (span > baseOpen.far) baseOpen = { far: span, cell, width: 0, fold: 0 };
    const box = worldBoxOf(other);
    const reach: number = span + other.solid.rise;
    if (
      box[3] + reach < selfBox[0] ||
      box[0] - reach > selfBox[3] ||
      box[4] + reach < selfBox[1] ||
      box[1] - reach > selfBox[4] ||
      box[5] + reach < selfBox[2] ||
      box[2] - reach > selfBox[5]
    )
      continue;
    const ob: Float64Array = other.solid.bounds;
    const osx: number = ob[3]! - ob[0]!;
    const osy: number = ob[4]! - ob[1]!;
    const osz: number = ob[5]! - ob[2]!;
    const oMaxAbs: number = Math.max(
      Math.abs(ob[0]!),
      Math.abs(ob[1]!),
      Math.abs(ob[2]!),
      Math.abs(ob[3]!),
      Math.abs(ob[4]!),
      Math.abs(ob[5]!),
    );
    const oSpan: number = Math.max(
      osx,
      osy,
      osz,
      16 * Number.EPSILON * oMaxAbs,
      Number.MIN_VALUE * 64,
    );
    const middle = {
      x: ob[3]! + oSpan + 0.13 * (osx + oSpan),
      y: ob[1]! + 0.37 * (osy + oSpan),
      z: ob[2]! + 0.29 * (osz + oSpan),
      turns: 0,
    };
    nearJoins.push({
      other,
      query: { solid: other.solid, root: 0, middle },
      box,
      cell,
      width,
      cuts,
    });
  }
  if (nearJoins.length === 0) {
    return {
      holds: new Float64Array(count).fill(1),
      folds: new Float64Array(count),
    };
  }
  const joinWindSlot: Float64Array = new Float64Array(2);
  const others: readonly IBeside[] = Array.from({ length: count }, (_, v): IBeside => {
    const [x, y, z] = leaveLoftFrame(frame, positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!);
    const [nx, ny, nz] = turnLoftFrame(frame, normals[3 * v]!, normals[3 * v + 1]!, normals[3 * v + 2]!);
    const isCut = (by: readonly ILoftComposition[]): boolean => by.some((cut) => (readLoftComposition(cut, x, y, z, 1e-6)?.distance ?? 1) < 0);
    const bare: boolean = cutters.length > 0 && isCut(cutters);
    let best: IBeside | null = null;
    let fold: number = 0;
    for (let j: number = 0; j < nearJoins.length; ++j) {
      const { other, query, box, cell, width, cuts } = nearJoins[j]!;
      // Beyond the round of the join and one cell nothing depends on the distance.
      const limit: number = best ? best.far / best.cell * cell : Math.max(cell, width);
      const reach: number = Math.max(0, limit) + other.solid.rise;
      if (
        x < box[0] - reach ||
        x > box[3] + reach ||
        y < box[1] - reach ||
        y > box[4] + reach ||
        z < box[2] - reach ||
        z > box[5] + reach
      )
        continue;
      joinWindSlot[1] = -1;
      const reading: ILoftSolidReading | null = readLoftSolid(
        query, ...enterLoftFrame(other.frame, x, y, z), limit, joinWindSlot,
      );
      if (joinWindSlot[1]! >= 0) query.hint = joinWindSlot[1]!;
      // A solid taken away here cannot bury or join this skin; a cut on this part still drops its join width.
      if (reading && reading.distance < limit) {
        if (cuts.length > 0 && isCut(cuts)) continue;
        const joinWidth: number = bare ? 0 : width;
        if (Math.abs(reading.distance) < joinWidth) fold = Math.max(fold, joinWidth);
        const [ox, oy, oz] = turnLoftFrame(other.frame, ...reading.normal);
        // Skins facing each other outside or at tangency do not trace one skin.
        if (reading.distance < -1e-6 * cell || nx * ox + ny * oy + nz * oz > 0)
          best = { far: reading.distance, cell, width: joinWidth, fold };
      }
    }
    return best ? { ...best, fold } : fold > 0 ? { ...baseOpen, fold } : baseOpen;
  });
  // The points that close the ends are the first and the last vertex.
  const last: number = charts[2 * (count - 1)]! - 1;
  const [start, end] = [!period && others[0]!.far < 0, !period && others[count - 1]!.far < 0];
  let anyBuried: boolean = false;
  let anyFold: boolean = false;
  for (let v: number = 0; v < count; ++v) {
    const o: IBeside = others[v]!;
    if (o.far < -SAME_SKIN * o.cell) anyBuried = true;
    if (o.fold > 0) anyFold = true;
    if (anyBuried && anyFold) break;
  }
  if (!start && !end && !anyBuried && !anyFold) {
    return {
      holds: new Float64Array(count).fill(1),
      folds: new Float64Array(count),
    };
  }
  const closing: boolean[] = Array.from({ length: count }, (_, v) =>
    (start && charts[2 * v]! <= 0) || (end && charts[2 * v]! >= last));
  const links: ReturnType<typeof linkVertices> = linkVertices(solid);
  const from = (source: (v: number) => boolean): IWays => measureWays(links, (v) => (source(v) ? 0 : Infinity));
  const clear: IWays = from((v) => !closing[v] && others[v]!.far > SAME_SKIN * others[v]!.cell);
  const buried: IWays = from((v) => others[v]!.far < -SAME_SKIN * others[v]!.cell);
  const ends: IWays = from((v) => closing[v]!);
  // The radius of a fold grows along the skin no faster than the way, so the width of a join has no step.
  const foldHint: Int32Array = new Int32Array(1).fill(-1);
  const rooms: Float64Array = measureWays(links, (v) => {
    const { fold } = others[v]!;
    if (closing[v] || !(fold > 0)) return Infinity;
    const radius: number = measureLoftFold(solid, v, 2 * fold, foldHint);
    return radius < 2 * fold ? radius : Infinity;
  }).ways;
  // A round narrower than one cell is an edge to the mesh.
  const folds: Float64Array = rooms.map((room, v) => 1 / Math.max(others[v]!.cell, room / 2));
  const ease = (t: number): number => (t >= 1 ? 1 : t <= 0 ? 0 : t * t * (3 - 2 * t));
  const holds: Float64Array = Float64Array.from({ length: count }, (_, v) => {
    const [out, inside]: [number, number] = [clear.ways[v]!, buried.ways[v]!];
    // The round of a join is over at two radii from the end. A skin that comes clear before that is needed there.
    const way: number = ends.ways[v]!;
    const whole: number = radius > 0 ? ease(way / (Math.min(2 * radius, way + out) || 1)) : way > 0 ? 1 : 0;
    if (inside === Infinity) return whole;
    if (out === Infinity) return 0;
    // Skins that cross at an angle join by their round, and near it both keep
    // their shares. A skin that sinks slowly passes over into the other one.
    const band: number = out + inside;
    const sine: number = (others[clear.from[v]!]!.far - others[buried.from[v]!]!.far) / (band || 1);
    const width: number = Math.min(others[v]!.width, 1 / folds[v]!);
    const scale: number = Math.max(width, others[v]!.cell);
    const crossing: number = width && ease((sine - CROSSING.from) / (CROSSING.to - CROSSING.from)) * (1 - ease(band / scale - 1));
    return whole * (crossing + (1 - crossing) * ease(inside / (band || 1)));
  });
  return { holds, folds };
}

/** Shortest ways from every vertex, and the vertices that they lead to. */
interface IWays {
  readonly ways: Float64Array;
  readonly from: Int32Array;
}

/** Duplicate-free ordered sparse adjacency rows for a solid's welded vertices. */
interface IVertexLinks {
  readonly same: Int32Array;
  readonly offsets: Int32Array;
  readonly neighbors: Int32Array;
  readonly weights: Float64Array;
}

/** Neighbours of every vertex and the ways to them. Vertices on one place are one. */
function linkVertices({ positions, triangles }: ILoftSolid): IVertexLinks {
  const vertexCount: number = positions.length / 3;
  const places: Map<string, number> = new Map();
  const same: Int32Array = new Int32Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const o: number = 3 * v;
    const key: string = `${positions[o]!},${positions[o + 1]!},${positions[o + 2]!}`;
    const first: number | undefined = places.get(key);
    if (first === undefined) {
      places.set(key, v);
      same[v] = v;
    } else {
      same[v] = first;
    }
  }
  // Pass 1: count raw undirected edge entries per welded vertex.
  const counts: Int32Array = new Int32Array(vertexCount);
  for (let i: number = 0; i < triangles.length; ++i) {
    const a: number = same[triangles[i]!]!;
    const b: number = same[triangles[i % 3 === 2 ? i - 2 : i + 1]!]!;
    if (a === b) continue;
    counts[a] = counts[a]! + 1;
    counts[b] = counts[b]! + 1;
  }
  const rawOffsets: Int32Array = new Int32Array(vertexCount + 1);
  for (let v: number = 0; v < vertexCount; ++v)
    rawOffsets[v + 1] = rawOffsets[v]! + counts[v]!;
  const totalRaw: number = rawOffsets[vertexCount]!;
  const rawTo: Int32Array = new Int32Array(totalRaw);
  const rawWay: Float64Array = new Float64Array(totalRaw);
  const cursor: Int32Array = rawOffsets.slice(0, vertexCount);
  // Pass 2: fill raw adjacency in exact triangle traversal order.
  for (let i: number = 0; i < triangles.length; ++i) {
    const a: number = same[triangles[i]!]!;
    const b: number = same[triangles[i % 3 === 2 ? i - 2 : i + 1]!]!;
    if (a === b) continue;
    const way: number = hypotBinary64(
      positions[3 * a]! - positions[3 * b]!,
      positions[3 * a + 1]! - positions[3 * b + 1]!,
      positions[3 * a + 2]! - positions[3 * b + 2]!,
    );
    const pa: number = cursor[a]!;
    cursor[a] = pa + 1;
    rawTo[pa] = b;
    rawWay[pa] = way;
    const pb: number = cursor[b]!;
    cursor[b] = pb + 1;
    rawTo[pb] = a;
    rawWay[pb] = way;
  }
  // Pass 3: compact in-place into duplicate-free rows preserving exact first-insertion order.
  const seen: Int32Array = new Int32Array(vertexCount).fill(-1);
  const offsets: Int32Array = new Int32Array(vertexCount + 1);
  let write: number = 0;
  for (let u: number = 0; u < vertexCount; ++u) {
    offsets[u] = write;
    const start: number = rawOffsets[u]!;
    const end: number = rawOffsets[u + 1]!;
    for (let k: number = start; k < end; ++k) {
      const nb: number = rawTo[k]!;
      if (seen[nb] === u) continue;
      seen[nb] = u;
      rawTo[write] = nb;
      rawWay[write] = rawWay[k]!;
      ++write;
    }
  }
  offsets[vertexCount] = write;
  return {
    same,
    offsets,
    neighbors: rawTo.subarray(0, write),
    weights: rawWay.subarray(0, write),
  };
}

/**
 * Shortest way over the edges from every vertex to the nearest source (Dijkstra).
 * A source may start with a way of its own. A vertex that starts at infinity is none.
 */
function measureWays(
  { same, offsets, neighbors, weights }: IVertexLinks,
  start: (v: number) => number,
): IWays {
  const vertexCount: number = same.length;
  const ways: Float64Array = new Float64Array(vertexCount).fill(Infinity);
  const from: Int32Array = new Int32Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) from[v] = v;

  let heapCap: number = Math.max(64, vertexCount);
  let heapWay: Float64Array = new Float64Array(heapCap);
  let heapNode: Int32Array = new Int32Array(heapCap);
  let heapSize: number = 0;

  const push = (way: number, v: number): void => {
    if (heapSize === heapCap) {
      heapCap <<= 1;
      const nextWay: Float64Array = new Float64Array(heapCap);
      const nextNode: Int32Array = new Int32Array(heapCap);
      nextWay.set(heapWay);
      nextNode.set(heapNode);
      heapWay = nextWay;
      heapNode = nextNode;
    }
    let i: number = heapSize++;
    while (i > 0) {
      const up: number = (i - 1) >> 1;
      if (!(heapWay[up]! > way)) break;
      heapWay[i] = heapWay[up]!;
      heapNode[i] = heapNode[up]!;
      i = up;
    }
    heapWay[i] = way;
    heapNode[i] = v;
  };

  for (let v: number = 0; v < vertexCount; ++v) {
    const first: number = same[v]!;
    const own: number = start(v);
    if (own >= ways[first]!) continue;
    ways[first] = own;
    from[first] = v;
    push(own, first);
  }

  while (heapSize > 0) {
    const way: number = heapWay[0]!;
    const v: number = heapNode[0]!;
    --heapSize;
    if (heapSize > 0) {
      const tailWay: number = heapWay[heapSize]!;
      const tailNode: number = heapNode[heapSize]!;
      let i: number = 0;
      for (;;) {
        const left: number = (i << 1) + 1;
        if (left >= heapSize) break;
        let next: number = i;
        let bestWay: number = tailWay;
        if (heapWay[left]! < bestWay) {
          next = left;
          bestWay = heapWay[left]!;
        }
        const right: number = left + 1;
        if (right < heapSize && heapWay[right]! < bestWay) next = right;
        if (next === i) break;
        heapWay[i] = heapWay[next]!;
        heapNode[i] = heapNode[next]!;
        i = next;
      }
      heapWay[i] = tailWay;
      heapNode[i] = tailNode;
    }
    if (way > ways[v]!) continue;
    const rowStart: number = offsets[v]!;
    const rowEnd: number = offsets[v + 1]!;
    const source: number = from[v]!;
    for (let k: number = rowStart; k < rowEnd; ++k) {
      const next: number = neighbors[k]!;
      const total: number = way + weights[k]!;
      if (total >= ways[next]!) continue;
      ways[next] = total;
      from[next] = source;
      push(total, next);
    }
  }

  const outWays: Float64Array = new Float64Array(vertexCount);
  const outFrom: Int32Array = new Int32Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const first: number = same[v]!;
    outWays[v] = ways[first]!;
    outFrom[v] = from[first]!;
  }
  return { ways: outWays, from: outFrom };
}
