import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { enterLoftFrame } from "./enterLoftFrame";
import { finishLoftSolidReading } from "./finishLoftSolidReading";
import { isSameLoftFrame } from "./isSameLoftFrame";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { measureLoftFold } from "./measureLoftFold";
import { nearestLoftTrianglePacket } from "./nearestLoftTrianglePacket";
import { readLoftComposition } from "./readLoftComposition";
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
  const JOIN_PACKET: number = 16;
  const chunkX: Float64Array = new Float64Array(JOIN_PACKET);
  const chunkY: Float64Array = new Float64Array(JOIN_PACKET);
  const chunkZ: Float64Array = new Float64Array(JOIN_PACKET);
  const chunkNX: Float64Array = new Float64Array(JOIN_PACKET);
  const chunkNY: Float64Array = new Float64Array(JOIN_PACKET);
  const chunkNZ: Float64Array = new Float64Array(JOIN_PACKET);
  const chunkBare: Uint8Array = new Uint8Array(JOIN_PACKET);
  const chunkBest: (IBeside | null)[] = new Array<IBeside | null>(JOIN_PACKET);
  const chunkFold: Float64Array = new Float64Array(JOIN_PACKET);
  const pktSlot: Int32Array = new Int32Array(JOIN_PACKET);
  const pktX: Float64Array = new Float64Array(JOIN_PACKET);
  const pktY: Float64Array = new Float64Array(JOIN_PACKET);
  const pktZ: Float64Array = new Float64Array(JOIN_PACKET);
  const pktLimit: Float64Array = new Float64Array(JOIN_PACKET);
  const pktSkinLimit: Float64Array = new Float64Array(JOIN_PACKET);
  const pktNearest: Int32Array = new Int32Array(JOIN_PACKET);
  const pktBest: Float64Array = new Float64Array(JOIN_PACKET);
  const pktS1: Float64Array = new Float64Array(JOIN_PACKET);
  const pktS2: Float64Array = new Float64Array(JOIN_PACKET);

  const others: IBeside[] = new Array<IBeside>(count);
  for (let vBase: number = 0; vBase < count; vBase += JOIN_PACKET) {
    const chunkLen: number = Math.min(JOIN_PACKET, count - vBase);
    for (let k: number = 0; k < chunkLen; ++k) {
      const v: number = vBase + k;
      const [x, y, z] = leaveLoftFrame(frame, positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!);
      const [nx, ny, nz] = turnLoftFrame(frame, normals[3 * v]!, normals[3 * v + 1]!, normals[3 * v + 2]!);
      chunkX[k] = x;
      chunkY[k] = y;
      chunkZ[k] = z;
      chunkNX[k] = nx;
      chunkNY[k] = ny;
      chunkNZ[k] = nz;
      chunkBare[k] =
        cutters.length > 0 &&
        cutters.some((cut) => (readLoftComposition(cut, x, y, z, 1e-6)?.distance ?? 1) < 0)
          ? 1
          : 0;
      chunkBest[k] = null;
      chunkFold[k] = 0;
    }
    for (let j: number = 0; j < nearJoins.length; ++j) {
      const { other, query, box, cell, width, cuts } = nearJoins[j]!;
      let pktCount: number = 0;
      for (let k: number = 0; k < chunkLen; ++k) {
        const best: IBeside | null = chunkBest[k]!;
        const skinLimit: number = best ? (best.far / best.cell) * cell : Math.max(cell, width);
        const searchLimit: number =
          chunkBare[k] === 0 && width > chunkFold[k]!
            ? Math.max(skinLimit, width)
            : skinLimit;
        const reach: number = Math.max(0, searchLimit) + other.solid.rise;
        const x: number = chunkX[k]!;
        const y: number = chunkY[k]!;
        const z: number = chunkZ[k]!;
        if (
          x < box[0] - reach ||
          x > box[3] + reach ||
          y < box[1] - reach ||
          y > box[4] + reach ||
          z < box[2] - reach ||
          z > box[5] + reach
        )
          continue;
        const [lx, ly, lz] = enterLoftFrame(other.frame, x, y, z);
        pktSlot[pktCount] = k;
        pktX[pktCount] = lx;
        pktY[pktCount] = ly;
        pktZ[pktCount] = lz;
        pktLimit[pktCount] = searchLimit;
        pktSkinLimit[pktCount] = skinLimit;
        ++pktCount;
      }
      if (pktCount === 0) continue;
      nearestLoftTrianglePacket(
        query,
        pktX,
        pktY,
        pktZ,
        pktLimit,
        pktCount,
        pktNearest,
        pktBest,
        pktS1,
        pktS2,
      );
      for (let p: number = 0; p < pktCount; ++p) {
        const k: number = pktSlot[p]!;
        const nearest: number = pktNearest[p]!;
        if (nearest >= 0) query.hint = nearest;
        const reading: ILoftSolidReading | null = finishLoftSolidReading(
          query,
          pktX[p]!,
          pktY[p]!,
          pktZ[p]!,
          nearest,
          pktBest[p]!,
          pktS1[p]!,
          pktS2[p]!,
        );
        const searchLimit: number = pktLimit[p]!;
        const skinLimit: number = pktSkinLimit[p]!;
        if (reading && reading.distance < searchLimit) {
          const x: number = chunkX[k]!;
          const y: number = chunkY[k]!;
          const z: number = chunkZ[k]!;
          if (
            cuts.length > 0 &&
            cuts.some((cut) => (readLoftComposition(cut, x, y, z, 1e-6)?.distance ?? 1) < 0)
          )
            continue;
          const joinWidth: number = chunkBare[k] === 1 ? 0 : width;
          if (Math.abs(reading.distance) < joinWidth && joinWidth > chunkFold[k]!)
            chunkFold[k] = joinWidth;
          if (reading.distance < skinLimit) {
            const [ox, oy, oz] = turnLoftFrame(other.frame, ...reading.normal);
            if (
              reading.distance < -1e-6 * cell ||
              chunkNX[k]! * ox + chunkNY[k]! * oy + chunkNZ[k]! * oz > 0
            )
              chunkBest[k] = { far: reading.distance, cell, width: joinWidth, fold: chunkFold[k]! };
          }
        }
      }
    }
    for (let k: number = 0; k < chunkLen; ++k) {
      const best: IBeside | null = chunkBest[k]!;
      const fold: number = chunkFold[k]!;
      others[vBase + k] = best
        ? { ...best, fold }
        : fold > 0
          ? { ...baseOpen, fold }
          : baseOpen;
    }
  }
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
  const foldHint: Int32Array = new Int32Array(1).fill(-1);
  const foldRadii: Float64Array = new Float64Array(count).fill(Infinity);
  let anyFoldRadius: boolean = false;
  if (anyFold) {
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
          foldRadii[v] = r;
          anyFoldRadius = true;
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
  const needClear: boolean = anyClear && (anyBuried || (anyClosing && radius > 0));
  const needEndsDijkstra: boolean = anyClosing && radius > 0;
  const needRooms: boolean = anyFoldRadius;
  const needGraph: boolean = needBuried || needClear || needEndsDijkstra || needRooms;

  const links: IVertexLinks | null = needGraph ? linkVertices(solid) : null;
  const clear: IWays | null = needClear
    ? measureWays(links!, (v) =>
        closing[v] === 0 && others[v]!.far > SAME_SKIN * others[v]!.cell ? 0 : Infinity,
      )
    : null;
  const buried: IWays | null = needBuried
    ? measureWays(links!, (v) =>
        others[v]!.far < -SAME_SKIN * others[v]!.cell ? 0 : Infinity,
      )
    : null;
  const ends: IWays | null = needEndsDijkstra
    ? measureWays(links!, (v) => (closing[v] !== 0 ? 0 : Infinity), 2 * radius)
    : null;
  // Preserve welded closing membership at `radius === 0` without running Dijkstra.
  let closedZero: Uint8Array | null = null;
  if (anyClosing && !(radius > 0)) {
    const same: Int32Array = links !== null ? links.same : weldVertices(positions);
    const closedGroup: Uint8Array = new Uint8Array(count);
    for (let v: number = 0; v < count; ++v) {
      if (closing[v] !== 0) closedGroup[same[v]!] = 1;
    }
    closedZero = new Uint8Array(count);
    for (let v: number = 0; v < count; ++v) closedZero[v] = closedGroup[same[v]!]!;
  }
  // Keep `rooms` unbounded: fold radius interpolation precedes radius limiting.
  const rooms: Float64Array | null = needRooms
    ? measureWays(links!, (v) => foldRadii[v]!).ways
    : null;

  // A round narrower than one cell is an edge to the mesh.
  const folds: Float64Array = new Float64Array(count);
  if (rooms !== null) {
    for (let v: number = 0; v < count; ++v)
      folds[v] = 1 / Math.max(others[v]!.cell, rooms[v]! / 2);
  }
  const ease = (t: number): number => (t >= 1 ? 1 : t <= 0 ? 0 : t * t * (3 - 2 * t));
  const holds: Float64Array = Float64Array.from({ length: count }, (_, v) => {
    const out: number = clear !== null ? clear.ways[v]! : Infinity;
    const inside: number = buried !== null ? buried.ways[v]! : Infinity;
    // The round of a join is over at two radii from the end. A skin that comes clear before that is needed there.
    const way: number =
      ends !== null ? ends.ways[v]! : closedZero !== null && closedZero[v] !== 0 ? 0 : Infinity;
    const whole: number = radius > 0 ? ease(way / (Math.min(2 * radius, way + out) || 1)) : way > 0 ? 1 : 0;
    if (inside === Infinity) return whole;
    if (out === Infinity) return 0;
    // Skins that cross at an angle join by their round, and near it both keep
    // their shares. A skin that sinks slowly passes over into the other one.
    const band: number = out + inside;
    const sine: number = (others[clear!.from[v]!]!.far - others[buried!.from[v]!]!.far) / (band || 1);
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
  const order: Int32Array = new Int32Array(vertexCount);
  let validCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const o: number = 3 * v;
    const x: number = positions[o]!;
    const y: number = positions[o + 1]!;
    const z: number = positions[o + 2]!;
    if (Number.isNaN(x) || Number.isNaN(y) || Number.isNaN(z)) {
      same[v] = v;
    } else {
      order[validCount++] = v;
    }
  }
  const sortable: Int32Array = order.subarray(0, validCount);
  sortable.sort((a: number, b: number): number => {
    const ao: number = 3 * a;
    const bo: number = 3 * b;
    const ax: number = positions[ao]! + 0;
    const bx: number = positions[bo]! + 0;
    if (ax !== bx) return ax < bx ? -1 : 1;
    const ay: number = positions[ao + 1]! + 0;
    const by: number = positions[bo + 1]! + 0;
    if (ay !== by) return ay < by ? -1 : 1;
    const az: number = positions[ao + 2]! + 0;
    const bz: number = positions[bo + 2]! + 0;
    if (az !== bz) return az < bz ? -1 : 1;
    return a - b;
  });
  let rep: number = -1;
  let rx: number = 0;
  let ry: number = 0;
  let rz: number = 0;
  for (let i: number = 0; i < validCount; ++i) {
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
    let h: number = view.getUint32(0, false) ^ Math.imul(view.getUint32(4, false), 0x9e3779b1);
    view.setFloat64(0, y + 0, false);
    h = Math.imul(h ^ view.getUint32(0, false), 0x85ebca6b) ^ view.getUint32(4, false);
    view.setFloat64(0, z + 0, false);
    h = Math.imul(h ^ view.getUint32(0, false), 0xc2b2ae35) ^ view.getUint32(4, false);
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
      if (positions[ro] === x && positions[ro + 1] === y && positions[ro + 2] === z) {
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
function linkVertices({ positions, triangles }: ILoftSolid): IVertexLinks {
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

/**
 * Shortest way over the edges from every vertex to the nearest source (Dijkstra).
 * A source may start with a way of its own. A vertex that starts at infinity is none.
 * When `maxWay` is finite, propagation stops once shortest distances reach `maxWay`.
 */
function measureWays(
  { same, offsets, neighbors, weights }: IVertexLinks,
  start: (v: number) => number,
  maxWay: number = Infinity,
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
    if (own >= maxWay || own >= ways[first]!) continue;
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
    if (way >= maxWay) break;
    if (way > ways[v]!) continue;
    const rowStart: number = offsets[v]!;
    const rowEnd: number = offsets[v + 1]!;
    const source: number = from[v]!;
    for (let k: number = rowStart; k < rowEnd; ++k) {
      const next: number = neighbors[k]!;
      const total: number = way + weights[k]!;
      if (total >= maxWay || total >= ways[next]!) continue;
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
