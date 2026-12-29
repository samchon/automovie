import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { compareDoubles } from "../scalar-arithmetic/compareDoubles";
import type { ILoftBeside } from "./ILoftBeside";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftLinks } from "./ILoftLinks";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftWays } from "./ILoftWays";
import { SAME_SKIN } from "./SAME_SKIN";
import { isSameLoftFrame } from "./isSameLoftFrame";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { measureLoftFold } from "./measureLoftFold";
import { measureLoftWays } from "./measureLoftWays";
import { nearestLoftTrianglePacket } from "./nearestLoftTrianglePacket";
import { placeBeyondLoft } from "./placeBeyondLoft";
import { readLoftBeside } from "./readLoftBeside";
import { reflectLoftFrame } from "./reflectLoftFrame";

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
 * What a difference takes away is no part of the body and keeps its share. A part that is
 * laid over a body again, to cover what was cut from it, joins as wide as it did before.
 *
 * @param symmetric The composition is its own reflection across x = 0.
 * @reference [Implicit Blending Revisited](https://webhome.cs.uvic.ca/~blob/publications/ibr.pdf): the reach of a blend from the radius of the small details beside it
 */
export function shareLoftSkin(
  tree: ILoftComposition,
  symmetric: boolean = false,
): ILoftComposition {
  const leaves: ILeaf[] = [];
  const spans: Map<ILoftComposition.IBlend, readonly ISpan[]> = new Map();
  /** The parts that add to the body stand in one row, and those of a child are a stretch of it. */
  const list = (node: ILoftComposition, cutters: readonly ILoftComposition[]): void => {
    if (node.type === "part") {
      leaves.push({ part: node, cutters, box: worldBoxOf(node) });
      return;
    }
    if (node.type !== "union") {
      const [first, ...cuts] = node.children;
      list(first!, [...cutters, ...cuts]);
      return;
    }
    spans.set(node, node.children.map((child) => {
      const from: number = leaves.length;
      list(child, cutters);
      return { from, to: leaves.length, cut: cutters.length, width: node.radius };
    }));
  };
  list(tree, []);

  /** Parts of a symmetric body that are settled, by their solid. */
  const known: Map<ILoftSolid, { readonly part: ILoftComposition.IPart; readonly settled: ISettled }[]> = new Map();
  const middles: Map<ILoftSolid, IMiddle> = new Map();
  const middleOf = (solid: ILoftSolid): IMiddle => {
    const found: IMiddle | undefined = middles.get(solid);
    if (found) return found;
    const middle: IMiddle = placeBeyondLoft(solid);
    middles.set(solid, middle);
    return middle;
  };
  let next: number = 0;
  const share = (node: ILoftComposition, radius: number, beside: readonly ISpan[]): ILoftComposition => {
    if (node.type !== "part") {
      const parted: readonly ISpan[] | undefined = spans.get(node);
      return {
        ...node, children: node.children.map((child, i) => {
          if (!parted) return i > 0 ? child : share(child, node.radius, beside);
          return share(child, node.radius, [...beside, ...parted.filter((_, k) => k !== i)]);
        }),
      };
    }
    const own: ILeaf = leaves[next++]!;
    // A part and its reflection in a symmetric body stand in the same surroundings.
    const twin: ILoftFrame | null = symmetric
      ? reflectLoftFrame(node.frame)
      : null;
    const same = known.get(node.solid);
    const settled: ISettled = same?.find(({ part }) => isSameLoftFrame(part.frame, twin))?.settled
      ?? settleSkin(own, joinsOf(leaves, beside), radius, middleOf);
    if (same) same.push({ part: node, settled });
    else if (symmetric) known.set(node.solid, [{ part: node, settled }]);
    return { ...node, ...settled };
  };
  return share(tree, 0, []);
}

type ISettled = Required<Pick<ILoftComposition.IPart, "holds" | "folds">>;

type IMiddle = NonNullable<ILoftComposition.IPart["middle"]>;

/** A part that adds to the body. */
interface ILeaf {
  readonly part: ILoftComposition.IPart;

  /** What is taken away from it, from outside to inside. */
  readonly cutters: readonly ILoftComposition[];

  /** Its bounds in the frame of the body. */
  readonly box: ReturnType<typeof worldBoxOf>;
}

/** The parts of one child of a union, as a stretch of their row. */
interface ISpan {
  readonly from: number;
  readonly to: number;

  /** How many of their cutters lie outside the union. */
  readonly cut: number;

  /** Width of the round of the union. */
  readonly width: number;
}

/** The round between two parts, and how many of the other one's cutters both have. */
interface IJoin {
  readonly leaf: ILeaf;
  readonly width: number;
  readonly cut: number;
}

/** What a part joins, from the outer unions to the inner ones. The innermost counts where a part stands in several. */
function joinsOf(leaves: readonly ILeaf[], beside: readonly ISpan[]): IJoin[] {
  const joins: Map<ILoftComposition.IPart, IJoin> = new Map();
  for (const { from, to, cut, width } of beside)
    for (let k: number = from; k < to; ++k) joins.set(leaves[k]!.part, { leaf: leaves[k]!, width, cut });
  return [...joins.values()];
}

function worldBoxOf(
  part: ILoftComposition.IPart,
): readonly [number, number, number, number, number, number] {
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
  { part, cutters, box: selfBox }: ILeaf, joins: IJoin[], radius: number, middleOf: (solid: ILoftSolid) => IMiddle,
): ISettled {
  const { solid } = part;
  const { positions, normals, charts, period } = solid;
  const count: number = positions.length / 3;
  // Only joins whose boxes overlap count. A place outside each candidate lets its winding
  // go by the crossings of one line instead of the sum of all solid angles.
  let baseOpen: ILoftBeside = {
    far: solid.detail,
    cell: solid.detail,
    width: 0,
    fold: 0,
  };
  const nearJoins: Parameters<typeof readLoftBeside>[0]["joins"][number][] = [];
  // Where a skin stands twice, the widest of its joins is met first and counts.
  for (const { leaf: { part: other, cutters: cuts, box }, width, cut } of joins.sort((a, b) => b.width - a.width)) {
    // The part itself, laid over a body once more, is the same skin and takes no share from it.
    if (other.solid === solid && isSameLoftFrame(other.frame, part.frame))
      continue;
    const cell: number = Math.min(solid.detail, other.solid.detail);
    const span: number = Math.max(cell, width);
    if (span > baseOpen.far) baseOpen = { far: span, cell, width: 0, fold: 0 };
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
    nearJoins.push({ part: { ...other, middle: middleOf(other.solid) }, cell, width, cuts: cuts.slice(cut) });
  }
  if (nearJoins.length === 0) {
    return {
      holds: new Float64Array(count).fill(1),
      folds: new Float64Array(count),
    };
  }
  const { others, depth }: ReturnType<typeof readLoftBeside> =
    readLoftBeside({ part, joins: nearJoins, cutters, open: baseOpen });
  // The points that close the ends are the first and the last vertex.
  const last: number = charts[2 * (count - 1)]! - 1;
  const [start, end] = [
    !period && others[0]!.far < 0,
    !period && others[count - 1]!.far < 0,
  ];
  let anyBuried: boolean = false;
  let anyFold: boolean = false;
  for (let v: number = 0; v < count; ++v) {
    const o: ILoftBeside = others[v]!;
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
  const anyClosing: boolean = start || end;
  const closing: Uint8Array = new Uint8Array(count);
  if (anyClosing) {
    for (let v: number = 0; v < count; ++v) {
      if ((start && charts[2 * v]! <= 0) || (end && charts[2 * v]! >= last))
        closing[v] = 1;
    }
  }
  let anyClear: boolean = false;
  for (let v: number = 0; v < count; ++v) {
    if (closing[v] === 0 && others[v]!.far > SAME_SKIN * others[v]!.cell) {
      anyClear = true;
      break;
    }
  }

  // The radius of a fold grows along the skin no faster than the way, so the width of a join has no step.
  let foldRadii: Float64Array | null = null;
  if (anyFold) {
    const foldHint: Int32Array = new Int32Array(1).fill(-1);
    const FOLD_PACKET: number = 8;
    const fVerts: Int32Array = new Int32Array(FOLD_PACKET);
    const fX: Float64Array = new Float64Array(FOLD_PACKET);
    const fY: Float64Array = new Float64Array(FOLD_PACKET);
    const fZ: Float64Array = new Float64Array(FOLD_PACKET);
    const fLimit: Float64Array = new Float64Array(FOLD_PACKET);
    const fNearest: Int32Array = new Int32Array(FOLD_PACKET);
    const fBest: Float64Array = new Float64Array(FOLD_PACKET);
    const fS1: Float64Array = new Float64Array(FOLD_PACKET);
    const fS2: Float64Array = new Float64Array(FOLD_PACKET);
    const foldPart: { readonly solid: ILoftSolid; readonly root: number; hint?: number } = {
      solid,
      root: 0,
    };
    let fCount: number = 0;
    const flushFoldPacket = (): void => {
      if (fCount === 0) return;
      if (foldHint[0]! >= 0) foldPart.hint = foldHint[0]!;
      nearestLoftTrianglePacket(
        foldPart,
        fX,
        fY,
        fZ,
        fLimit,
        fCount,
        fNearest,
        fBest,
        fS1,
        fS2,
      );
      for (let i: number = 0; i < fCount; ++i) {
        const v: number = fVerts[i]!;
        const lim: number = fLimit[i]!;
        const r: number = measureLoftFold(solid, v, lim, foldHint, {
          nearest: fNearest[i]!,
          best: fBest[i]!,
          s1: fS1[i]!,
          s2: fS2[i]!,
        });
        if (r < lim) {
          foldRadii ??= new Float64Array(count).fill(Infinity);
          foldRadii[v] = r;
        }
      }
      fCount = 0;
    };
    for (let v: number = 0; v < count; ++v) {
      const { fold } = others[v]!;
      if (closing[v] !== 0 || !(fold > 0)) continue;
      const lim: number = 2 * fold;
      const o: number = 3 * v;
      fVerts[fCount] = v;
      fX[fCount] = positions[o]! + lim * normals[o]!;
      fY[fCount] = positions[o + 1]! + lim * normals[o + 1]!;
      fZ[fCount] = positions[o + 2]! + lim * normals[o + 2]!;
      fLimit[fCount] = lim;
      ++fCount;
      if (fCount === FOLD_PACKET) flushFoldPacket();
    }
    flushFoldPacket();
  }

  // Only run the Dijkstra waves whose results can influence `holds` or `folds`.
  const needBuried: boolean = anyBuried;
  const needClear: boolean = anyClear &&
    (anyBuried ||
    (anyClosing &&
    radius > 0));
  const needEndsDijkstra: boolean = anyClosing && radius > 0;
  const radii = foldRadii as Float64Array | null;
  const needRooms: boolean = radii !== null;
  const needGraph: boolean = needBuried ||
    needClear ||
    needEndsDijkstra ||
    needRooms;

  const links: ILoftLinks | null = needGraph ? linkVertices(solid) : null;
  const isClear = (v: number): boolean => closing[v] === 0 &&
    others[v]!.far > SAME_SKIN * others[v]!.cell;
  const isBuried = (v: number): boolean => others[v]!.far <
    -SAME_SKIN * others[v]!.cell;
  // A clear skin has its whole share, and one that lies two widths of a join deep has none,
  // whatever their ways are. Only what stands between both reads them.
  const wanted = (v: number): boolean => !isClear(v) && !isBuried(v);
  const clear: ILoftWays | null = needClear
    ? measureLoftWays(links!, (v) => (isClear(v) ? 0 : Infinity), {
        wanted,
        enough: 2 * others.reduce((most, { width, cell }) => Math.max(most, width, cell), 0),
      })
    : null;
  const buried: ILoftWays | null = needBuried
    ? measureLoftWays(links!, (v) => (isBuried(v) ? 0 : Infinity), {
        wanted,
        enough: 0,
      })
    : null;
  const ends: ILoftWays | null = needEndsDijkstra
    ? measureLoftWays(links!, (v) => (closing[v] !== 0 ? 0 : Infinity), {
        most: 2 * radius,
      })
    : null;
  // Preserve welded closing membership at `radius === 0` without running Dijkstra.
  let closedZero: Uint8Array | null = null;
  if (anyClosing && !(radius > 0)) {
    const same: Int32Array = links !== null
      ? links.same
      : weldVertices(positions);
    const closedGroup: Uint8Array = new Uint8Array(count);
    for (let v: number = 0; v < count; ++v) {
      if (closing[v] !== 0) closedGroup[same[v]!] = 1;
    }
    closedZero = new Uint8Array(count);
    for (let v: number = 0; v < count; ++v)
      closedZero[v] = closedGroup[same[v]!]!;
  }
  // Keep `rooms` unbounded: fold radius interpolation precedes radius limiting.
  const rooms: Float64Array | null = radii
    ? measureLoftWays(links!, (v) => radii[v]!).ways
    : null;

  // A round narrower than one cell is an edge to the mesh.
  const folds: Float64Array = new Float64Array(count);
  if (rooms !== null) {
    for (let v: number = 0; v < count; ++v)
      folds[v] = 1 / Math.max(others[v]!.cell, rooms[v]! / 2);
  }
  const ease = (t: number): number => (t >= 1
    ? 1
    : t <= 0
      ? 0
      : t * t * (3 - 2 * t));
  const holds: Float64Array = Float64Array.from({ length: count }, (_, v) => {
    const out: number = clear !== null ? clear.ways[v]! : Infinity;
    const inside: number = buried !== null ? buried.ways[v]! : Infinity;
    // The round of a join is over at two radii from the end. A skin that comes clear before that is needed there.
    const way: number =
      ends !== null ? ends.ways[v]! : closedZero !== null && closedZero[v] !== 0 ? 0 : Infinity;
    const whole: number = radius > 0 ? ease(way / (Math.min(2 * radius, way + out) || 1)) : way > 0 ? 1 : 0;
    if (out === 0 || inside === Infinity) return whole;
    if (out === Infinity) return 0;
    // Skins that cross at an angle join by their round, and near it both keep
    // their shares. A skin that sinks slowly passes over into the other one.
    const band: number = out + inside;
    const width: number = Math.min(others[v]!.width, 1 / folds[v]!);
    const scale: number = Math.max(width, others[v]!.cell);
    const beside: number = 1 - ease(band / scale - 1);
    // A straight side can span the whole join in one edge. As the two samples leave
    // the join their distances cease to tell its slope. Read the angle of the two
    // gradients there instead (Gourmel et al., A Gradient-Based Implicit Blend, 2013).
    const bv: number = buried!.from[v]!;
    const across: number = width && beside &&
      (others[clear!.from[v]!]!.far + depth(bv, CROSSING.to * band)) / (band || 1);
    const cosine: number = others[v]!.cosine ?? 1;
    const sineAtV: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
    const local: number = width && beside < 1 ? sineAtV : 0;
    const steep = (sine: number): number => ease((sine - CROSSING.from) / (CROSSING.to - CROSSING.from));
    const baseCrossing: number = beside * steep(across) + (1 - beside) * steep(local);
    // Where a steep third skin buries this surface across an overlapping parallel apron
    // (`sineAtV` small so `localSteep < 1`), `others[v]` records the parallel neighbour
    // while `bv` records the steep wall. Preserve `baseCrossing` unchanged whenever
    // `others[v]` itself already crosses steeply (`localSteep === 1`), even at `beside === 1`.
    const localSteep: number = width && others[v]!.cosine !== undefined ? steep(sineAtV) : 0;
    let buriedSteep: number = 0;
    if (localSteep < 1 && !others[v]!.bare) {
      if (others[bv]!.far === -Infinity && others[bv]!.width > 0)
        depth(bv, Infinity);
      const buriedEntry: ILoftBeside = others[bv]!;
      const buriedWidth: number = Math.min(buriedEntry.width, 1 / folds[bv]!);
      if (buriedWidth > 0 && buriedEntry.cosine !== undefined) {
        const bc: number = buriedEntry.cosine;
        buriedSteep = steep(Math.sqrt(Math.max(0, 1 - bc * bc)));
      }
    }
    const crossing: number =
      buriedSteep > baseCrossing
        ? baseCrossing + (1 - localSteep) * (buriedSteep - baseCrossing)
        : baseCrossing;
    return whole * (crossing + (1 - crossing) * ease(inside / (band || 1)));
  });
  return { holds, folds };
}

/** Maximum hash-table bucket count (`2^28`), preventing signed 32-bit shift overflow. */
const MAX_WELD_BUCKETS: number = 268435456;

/** Maximum chain probes before switching to exact O(N log N) lexicographic welding. */
const MAX_WELD_CHAIN: number = 16;

/**
 * Exact O(N log N) lexicographic fallback when a hash bucket chain exceeds
 * {@link MAX_WELD_CHAIN}, preserving exact IEEE-754 equality (`-0 === +0`,
 * `NaN` unmerged) and first-index representative selection.
 */
function weldVerticesSorted(positions: Float64Array): Int32Array {
  const vertexCount: number = positions.length / 3;
  const same: Int32Array = new Int32Array(vertexCount);
  const sortable: Int32Array = new Int32Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) sortable[v] = v;
  sortable.sort((a: number, b: number): number => {
    const ao: number = 3 * a;
    const bo: number = 3 * b;
    const ax: number = positions[ao]! + 0;
    const bx: number = positions[bo]! + 0;
    const x: number = compareDoubles(ax, bx);
    if (x !== 0) return x;
    const ay: number = positions[ao + 1]! + 0;
    const by: number = positions[bo + 1]! + 0;
    const y: number = compareDoubles(ay, by);
    if (y !== 0) return y;
    const az: number = positions[ao + 2]! + 0;
    const bz: number = positions[bo + 2]! + 0;
    const z: number = compareDoubles(az, bz);
    if (z !== 0) return z;
    return a - b;
  });
  let rep: number = -1;
  let rx: number = 0;
  let ry: number = 0;
  let rz: number = 0;
  for (let i: number = 0; i < vertexCount; ++i) {
    const v: number = sortable[i]!;
    const o: number = 3 * v;
    const x: number = positions[o]!;
    const y: number = positions[o + 1]!;
    const z: number = positions[o + 2]!;
    if (rep !== -1 && x === rx && y === ry && z === rz) {
      same[v] = rep;
    } else {
      rep = v;
      rx = x;
      ry = y;
      rz = z;
      same[v] = v;
    }
  }
  return same;
}

/**
 * Map every vertex to the first vertex at the exact same `(x, y, z)` using
 * numeric IEEE-754 hashing (`-0` normalized to `+0`) with bounded chain probing
 * and exact O(N log N) lexicographic fallback on adversarial collisions.
 */
function weldVertices(positions: Float64Array): Int32Array {
  const vertexCount: number = positions.length / 3;
  const same: Int32Array = new Int32Array(vertexCount);
  if (vertexCount === 0) return same;
  let buckets: number = 16;
  const target: number = vertexCount * 2;
  while (buckets < target && buckets < MAX_WELD_BUCKETS) buckets *= 2;
  const mask: number = buckets - 1;
  const head: Int32Array = new Int32Array(buckets).fill(-1);
  const next: Int32Array = new Int32Array(vertexCount).fill(-1);
  const view: DataView = new DataView(new ArrayBuffer(8));
  for (let v: number = 0; v < vertexCount; ++v) {
    const o: number = 3 * v;
    const x: number = positions[o]!;
    const y: number = positions[o + 1]!;
    const z: number = positions[o + 2]!;
    view.setFloat64(0, x + 0, false);
    let h: number = view.getUint32(0, false) ^
      Math.imul(view.getUint32(4, false), 0x9e3779b1);
    view.setFloat64(0, y + 0, false);
    h =
      Math.imul(h ^ view.getUint32(0, false), 0x85ebca6b) ^ view.getUint32(4, false);
    view.setFloat64(0, z + 0, false);
    h =
      Math.imul(h ^ view.getUint32(0, false), 0xc2b2ae35) ^ view.getUint32(4, false);
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    const bucket: number = h & mask;
    let rep: number = head[bucket]!;
    let found: number = -1;
    let steps: number = 0;
    while (rep !== -1) {
      const ro: number = 3 * rep;
      if (
        positions[ro] === x &&
        positions[ro +
        1] === y &&
        positions[ro +
        2] === z
      ) {
        found = rep;
        break;
      }
      if (++steps >= MAX_WELD_CHAIN) return weldVerticesSorted(positions);
      rep = next[rep]!;
    }
    if (found === -1) {
      next[v] = head[bucket]!;
      head[bucket] = v;
      same[v] = v;
    } else {
      same[v] = found;
    }
  }
  return same;
}

/** Neighbours of every vertex and the ways to them. Vertices on one place are one. */
function linkVertices({ positions, triangles }: ILoftSolid): ILoftLinks {
  const vertexCount: number = positions.length / 3;
  const same: Int32Array = weldVertices(positions);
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
  const rawTwin: Int32Array = new Int32Array(totalRaw);
  const cursor: Int32Array = rawOffsets.slice(0, vertexCount);
  // Pass 2: fill raw adjacency with paired twin indices in exact triangle traversal order.
  for (let i: number = 0; i < triangles.length; ++i) {
    const a: number = same[triangles[i]!]!;
    const b: number = same[triangles[i % 3 === 2 ? i - 2 : i + 1]!]!;
    if (a === b) continue;
    const pa: number = cursor[a]!;
    cursor[a] = pa + 1;
    const pb: number = cursor[b]!;
    cursor[b] = pb + 1;
    rawTo[pa] = b;
    rawTo[pb] = a;
    rawTwin[pa] = pb;
    rawTwin[pb] = pa;
  }
  // Pass 3: compact in-place into duplicate-free rows preserving exact first-insertion order,
  // evaluating each unique undirected welded edge norm once (`u < nb`) and mirroring in O(1) via `rawTwin`.
  const seen: Int32Array = new Int32Array(vertexCount).fill(-1);
  const rawSlot: Int32Array = new Int32Array(totalRaw);
  const rawWeights: Float64Array = new Float64Array(totalRaw);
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
      const slot: number = write++;
      rawTo[slot] = nb;
      rawSlot[k] = slot;
      if (u < nb) {
        rawWeights[slot] = hypotBinary64(
          positions[3 * u]! - positions[3 * nb]!,
          positions[3 * u + 1]! - positions[3 * nb + 1]!,
          positions[3 * u + 2]! - positions[3 * nb + 2]!,
        );
      } else {
        rawWeights[slot] = rawWeights[rawSlot[rawTwin[k]!]!]!;
      }
    }
  }
  offsets[vertexCount] = write;
  return {
    same,
    offsets,
    neighbors: rawTo.subarray(0, write),
    weights: rawWeights.subarray(0, write),
  };
}
