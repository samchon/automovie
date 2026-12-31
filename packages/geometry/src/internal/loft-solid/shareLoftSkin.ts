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
import { createFoldScratch } from "./createFoldScratch";
import { measureLoftFold } from "./measureLoftFold";
import { measureLoftWays } from "./measureLoftWays";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { placeBeyondLoft } from "./placeBeyondLoft";
import { readLoftBeside } from "./readLoftBeside";
import { reflectLoftFrame } from "./reflectLoftFrame";
import { turnLoftFrame } from "./turnLoftFrame";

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
 * @param demand A point reader needs shares only for parts reached by a search.
 * @reference [Implicit Blending Revisited](https://webhome.cs.uvic.ca/~blob/publications/ibr.pdf): the reach of a blend from the radius of the small details beside it
 */
export function shareLoftSkin(
  tree: ILoftComposition,
  symmetric: boolean = false,
  demand: "all" | "reading" = "all",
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
  /** Settled records with exact inputs for certified reflection reuse when `symmetric` is false (#8605). */
  const certified: Map<ILoftSolid, ICertifiedSettlement[]> = new Map();
  /** Per-invocation solid adjacency graph reuse across repeated/paired occurrences. */
  const linksBySolid: Map<ILoftSolid, ILoftLinks> = new Map();
  const linksOf = (solid: ILoftSolid): ILoftLinks => {
    let found: ILoftLinks | undefined = linksBySolid.get(solid);
    if (found === undefined) {
      found = linkVertices(solid);
      linksBySolid.set(solid, found);
    }
    return found;
  };
  /** Per-invocation mirror symmetry certification across `x = 0` for midline peers (#8605). */
  const selfMirroredCache: Map<ILoftSolid, { readonly frame: ILoftFrame | null; readonly mirrored: boolean }[]> = new Map();
  const isSelfMirroredX = (part: ILoftComposition.IPart): boolean => {
    const entries = selfMirroredCache.get(part.solid);
    if (entries !== undefined) {
      for (let i: number = 0; i < entries.length; ++i) {
        if (isSameLoftFrame(entries[i]!.frame, part.frame)) return entries[i]!.mirrored;
      }
    }
    const mirrored: boolean = certifySelfMirroredX(part);
    if (entries !== undefined) entries.push({ frame: part.frame, mirrored });
    else selfMirroredCache.set(part.solid, [{ frame: part.frame, mirrored }]);
    return mirrored;
  };
  const middles: Map<ILoftSolid, IMiddle> = new Map();
  const middleOf = (solid: ILoftSolid): IMiddle => {
    const found: IMiddle | undefined = middles.get(solid);
    if (found) return found;
    const middle: IMiddle = placeBeyondLoft(solid);
    middles.set(solid, middle);
    return middle;
  };
  const settle = (own: ILeaf, radius: number, beside: ILevel | null): ISettled => {
    const node: ILoftComposition.IPart = own.part;
    // A part and its reflection in a symmetric body stand in the same surroundings.
    const twin: ILoftFrame | null = symmetric
      ? reflectLoftFrame(node.frame)
      : null;
    const same = known.get(node.solid);
    const settled: ISettled = same?.find(({ part }) => isSameLoftFrame(part.frame, twin))?.settled
      ?? settleSkin(
        own,
        joinsOf(leaves, beside),
        radius,
        middleOf,
        linksOf,
        linksBySolid,
        symmetric ? null : certified,
        isSelfMirroredX,
      );
    if (same) same.push({ part: node, settled });
    else if (symmetric) known.set(node.solid, [{ part: node, settled }]);
    return settled;
  };
  // The reflected choice can depend on earlier occurrences of this solid alone.
  // Run those in order even if the first probe reaches the opposite side.
  const pending: Map<ILoftSolid, IQueue> | undefined = demand === "reading" ? new Map() : undefined;
  let next: number = 0;
  const share = (node: ILoftComposition, radius: number, beside: ILevel | null): ILoftComposition => {
    if (node.type !== "part") {
      const parted: readonly ISpan[] | undefined = spans.get(node);
      return {
        ...node, children: node.children.map((child, i) => {
          if (!parted) return i > 0 ? child : share(child, node.radius, beside);
          return share(child, node.radius, { parent: beside, spans: parted, own: i });
        }),
      };
    }
    const own: ILeaf = leaves[next++]!;
    if (!pending) return { ...node, ...settle(own, radius, beside) };
    const queue: IQueue = pending.get(node.solid) ?? { jobs: [], next: 0 };
    if (!queue.jobs.length) pending.set(node.solid, queue);
    let value: ISettled | undefined;
    const end: number = queue.jobs.push(() => { value = settle(own, radius, beside); });
    const read = (): ISettled => {
      if (value) return value;
      while (queue.next < end) {
        queue.jobs[queue.next]!();
        queue.jobs[queue.next++] = undefined;
      }
      if (queue.next === queue.jobs.length) {
        linksBySolid.delete(node.solid);
        known.delete(node.solid);
        certified.delete(node.solid);
        pending.delete(node.solid);
      }
      return value!;
    };
    return {
      ...node,
      get holds() { return read().holds; },
      get folds() { return read().folds; },
    };
  };
  return share(tree, 0, null);
}

interface IQueue {
  readonly jobs: Array<(() => void) | undefined>;
  next: number;
}

/** A link to the surrounding union keeps its siblings shared between pending parts. */
interface ILevel {
  readonly parent: ILevel | null;
  readonly spans: readonly ISpan[];
  readonly own: number;
}

type ISettled = Required<Pick<ILoftComposition.IPart, "holds" | "folds">>;

type IMiddle = NonNullable<ILoftComposition.IPart["middle"]>;

interface ICertifiedSettlement {
  readonly part: ILoftComposition.IPart;
  readonly radius: number;
  readonly baseOpen: ILoftBeside;
  readonly cutters: readonly ILoftComposition[];
  readonly nearJoins: readonly Parameters<typeof readLoftBeside>[0]["joins"][number][];
  readonly settled: ISettled;
}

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
function joinsOf(leaves: readonly ILeaf[], beside: ILevel | null): IJoin[] {
  const joins: Map<ILoftComposition.IPart, IJoin> = new Map();
  const levels: ILevel[] = [];
  for (let level: ILevel | null = beside; level; level = level.parent) levels.push(level);
  for (let i: number = levels.length - 1; i >= 0; --i) {
    const { spans, own } = levels[i]!;
    for (let j: number = 0; j < spans.length; ++j) {
      if (j === own) continue;
      const { from, to, cut, width } = spans[j]!;
      for (let k: number = from; k < to; ++k) joins.set(leaves[k]!.part, { leaf: leaves[k]!, width, cut });
    }
  }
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
  { part, cutters, box: selfBox }: ILeaf,
  joins: IJoin[],
  radius: number,
  middleOf: (solid: ILoftSolid) => IMiddle,
  linksOf: (solid: ILoftSolid) => ILoftLinks,
  linksBySolid: ReadonlyMap<ILoftSolid, ILoftLinks>,
  certified: Map<ILoftSolid, ICertifiedSettlement[]> | null,
  isSelfMirroredX: (part: ILoftComposition.IPart) => boolean,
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
  if (certified !== null) {
    const candidates: ICertifiedSettlement[] | undefined = certified.get(solid);
    if (candidates !== undefined) {
      const mirroredFrame: ILoftFrame = reflectLoftFrame(part.frame);
      for (let i: number = 0; i < candidates.length; ++i) {
        const prev: ICertifiedSettlement = candidates[i]!;
        if (
          prev.radius === radius &&
          prev.baseOpen.far === baseOpen.far &&
          prev.baseOpen.cell === baseOpen.cell &&
          prev.nearJoins.length === nearJoins.length &&
          isSameLoftFrame(prev.part.frame, mirroredFrame) &&
          areCutterListsMirrored(prev.cutters, cutters, isSelfMirroredX) &&
          areNearJoinsMirrored(prev.nearJoins, nearJoins, isSelfMirroredX)
        ) {
          return prev.settled;
        }
      }
    }
  }
  // A sharp difference guarded by the part itself (`difference(0, outer, ..., part)`)
  // has distance `max(d_outer, -0) >= 0` at every vertex of `part` and can never cut it.
  const ownCutters: readonly ILoftComposition[] = cutters.length === 0
    ? cutters
    : cutters.filter((cut) => !isSelfGuardedCut(cut, part));
  const { others, depth }: ReturnType<typeof readLoftBeside> =
    readLoftBeside({ part, joins: nearJoins, cutters: ownCutters, open: baseOpen });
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
    const plain: ISettled = {
      holds: new Float64Array(count).fill(1),
      folds: new Float64Array(count),
    };
    if (certified !== null) {
      const record: ICertifiedSettlement = { part, radius, baseOpen, cutters, nearJoins, settled: plain };
      const list = certified.get(solid);
      if (list !== undefined) list.push(record);
      else certified.set(solid, [record]);
    }
    return plain;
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
    // Map each vertex once to an incident triangle of `solid`. On convex/flat vertices,
    // `c = p + lim * n` lies at distance `<= lim` from any triangle containing `p`,
    // collapsing `nearestLoftTriangle`'s initial ceiling from `(lim + rise)^2`
    // straight down to `lim^2` before descending the BVH (bit-exact witness & ties).
    const { triangles } = solid;
    const vertexTri: Int32Array = new Int32Array(count).fill(-1);
    const triCount: number = triangles.length / 3;
    for (let t: number = 0; t < triCount; ++t) {
      const t3: number = 3 * t;
      const a: number = triangles[t3]!;
      const b: number = triangles[t3 + 1]!;
      const c: number = triangles[t3 + 2]!;
      if (vertexTri[a] === -1) vertexTri[a] = t;
      if (vertexTri[b] === -1) vertexTri[b] = t;
      if (vertexTri[c] === -1) vertexTri[c] = t;
    }
    const foldHint: Int32Array = new Int32Array(1).fill(-1);
    const foldScratch = createFoldScratch();
    const foldHit: Float64Array = foldScratch.hitScratch;
    const foldPart: { readonly solid: ILoftSolid; readonly root: number; hint?: number } = {
      solid,
      root: 0,
    };
    const step0: { nearest: number; best: number; s1: number; s2: number } = {
      nearest: -1,
      best: 0,
      s1: 0,
      s2: 0,
    };
    for (let v: number = 0; v < count; ++v) {
      const { fold } = others[v]!;
      if (closing[v] !== 0 || fold <= 0) continue;
      const lim: number = 2 * fold;
      const o: number = 3 * v;
      const px: number = positions[o]!;
      const py: number = positions[o + 1]!;
      const pz: number = positions[o + 2]!;
      const nx: number = normals[o]!;
      const ny: number = normals[o + 1]!;
      const nz: number = normals[o + 2]!;
      const cx: number = px + lim * nx;
      const cy: number = py + lim * ny;
      const cz: number = pz + lim * nz;
      const incident: number = vertexTri[v]!;
      foldPart.hint = incident >= 0 ? incident : undefined;
      const nearest: number = nearestLoftTriangle(
        foldPart,
        cx,
        cy,
        cz,
        lim,
        foldHit,
        solid,
        foldScratch.nearest,
        foldHint[0]!,
      );
      step0.nearest = nearest;
      step0.best = foldHit[0]!;
      step0.s1 = foldHit[1]!;
      step0.s2 = foldHit[2]!;
      const r: number = measureLoftFold(solid, v, lim, foldHint, step0, foldScratch);
      if (r < lim) {
        foldRadii ??= new Float64Array(count).fill(Infinity);
        foldRadii[v] = r;
      }
    }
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

  const links: ILoftLinks | null = needGraph ? linksOf(solid) : null;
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
        trackFrom: false,
      })
    : null;
  // Preserve welded closing membership at `radius === 0` without running Dijkstra.
  let closedZero: Uint8Array | null = null;
  if (anyClosing && radius <= 0) {
    const same: Int32Array = links !== null
      ? links.same
      : linksBySolid.get(solid)?.same ?? weldVertices(positions);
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
    ? measureLoftWays(links!, (v) => radii[v]!, { trackFrom: false }).ways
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
  const steep = (sine: number): number =>
    ease((sine - CROSSING.from) / (CROSSING.to - CROSSING.from));
  // Identify buried-rim representatives directly adjacent to unburied vertices so a skin
  // that entered a neighbor tangentially cannot reactivate its crossing hold deeper inside
  // that same neighbor solely because the buried dome curves steeply underground.
  let rim: ILoftWays | null = null;
  if (clear !== null && buried !== null && links !== null) {
    const { same, offsets, neighbors } = links;
    const rimMask: Uint8Array = new Uint8Array(count);
    let anyRim: boolean = false;
    let anyDeepBuried: boolean = false;
    for (let v: number = 0; v < count; ++v) {
      if (same[v] !== v) continue;
      if (buried.ways[v] !== 0 || clear.ways[v] === Infinity) continue;
      const end: number = offsets[v + 1]!;
      let touchesUnburied: boolean = false;
      for (let k: number = offsets[v]!; k < end; ++k) {
        if (buried.ways[neighbors[k]!]! > 0) {
          touchesUnburied = true;
          break;
        }
      }
      if (touchesUnburied) {
        rimMask[v] = 1;
        anyRim = true;
      } else {
        anyDeepBuried = true;
      }
    }
    if (anyRim && anyDeepBuried) {
      rim = measureLoftWays(
        links,
        (v) => (rimMask[same[v]!] !== 0 ? 0 : Infinity),
        {
          wanted: (v) =>
            buried.ways[v] === 0 &&
            clear.ways[v] !== Infinity &&
            rimMask[same[v]!] === 0,
          enough: 0,
        },
      );
    }
  }
  const baseCrossingOf = (vertex: number): number => {
    const vOut: number = clear !== null ? clear.ways[vertex]! : Infinity;
    const vInside: number = buried !== null ? buried.ways[vertex]! : Infinity;
    if (vOut === 0 || vInside === Infinity || vOut === Infinity) return 0;
    const vBand: number = vOut + vInside;
    const vWidth: number = Math.min(others[vertex]!.width, 1 / folds[vertex]!);
    const vScale: number = Math.max(vWidth, others[vertex]!.cell);
    const vBeside: number = 1 - ease(vBand / vScale - 1);
    const vBv: number = buried!.from[vertex]!;
    const vAcross: number =
      vWidth && vBeside
        ? (others[clear!.from[vertex]!]!.far +
            depth(vBv, CROSSING.to * vBand)) /
          (vBand || 1)
        : 0;
    const vCosine: number = others[vertex]!.cosine ?? 1;
    const vLocal: number =
      vWidth && vBeside < 1
        ? Math.sqrt(Math.max(0, 1 - vCosine * vCosine))
        : 0;
    return vBeside * steep(vAcross) + (1 - vBeside) * steep(vLocal);
  };
  const rimCrossingCache: Float64Array | null =
    rim !== null ? new Float64Array(count).fill(-1) : null;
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
    const bv: number = buried!.from[v]!;
    const baseCrossing: number = baseCrossingOf(v);
    let effectiveBase: number = baseCrossing;
    // A buried continuation inside the same neighbor cannot reactivate a steeper
    // crossing hold than the exposed crossing rim where it went underground.
    if (inside === 0 && rim !== null && rim.ways[v]! > 0 && !others[v]!.bare) {
      const rv: number = rim.from[v]!;
      const ownOrder: number | undefined = others[v]!.order;
      const rimOrder: number | undefined = others[rv]!.order;
      if (
        ownOrder !== undefined &&
        rimOrder !== undefined &&
        ownOrder === rimOrder
      ) {
        let rc: number = rimCrossingCache![rv]!;
        if (rc < 0) {
          rc = baseCrossingOf(rv);
          rimCrossingCache![rv] = rc;
        }
        if (rc < effectiveBase) effectiveBase = rc;
      }
    }
    // For unburied transition vertices (`inside > 0`), a steep third wall burying
    // the skin at `bv` keeps the exposed surface held even when an overlapping
    // parallel apron occupies `others[v]` or widens `band`. Require `bv` to belong
    // to a different neighbor than `others[v]` so a same-neighbor tangent handoff
    // whose buried dome curves steeply underground cannot jump `hold` up to 1.
    let buriedSteep: number = 0;
    if (inside > 0 && !others[v]!.bare) {
      if (others[bv]!.far === -Infinity && others[bv]!.width > 0)
        depth(bv, Infinity);
      const buriedEntry: ILoftBeside = others[bv]!;
      const ownOrder: number | undefined = others[v]!.order;
      const buriedOrder: number | undefined = buriedEntry.order;
      if (
        ownOrder !== undefined &&
        buriedOrder !== undefined &&
        buriedOrder !== ownOrder
      ) {
        const buriedWidth: number = Math.min(buriedEntry.width, 1 / folds[bv]!);
        if (buriedWidth > 0 && buriedEntry.cosine !== undefined) {
          const bc: number = buriedEntry.cosine;
          buriedSteep = steep(Math.sqrt(Math.max(0, 1 - bc * bc)));
        }
      }
    }
    const crossing: number = Math.max(effectiveBase, buriedSteep);
    return whole * (crossing + (1 - crossing) * ease(inside / (band || 1)));
  });
  const settled: ISettled = { holds, folds };
  if (certified !== null) {
    const record: ICertifiedSettlement = { part, radius, baseOpen, cutters, nearJoins, settled };
    const list = certified.get(solid);
    if (list !== undefined) list.push(record);
    else certified.set(solid, [record]);
  }
  return settled;
}

function arePartsMirrored(
  a: ILoftComposition.IPart,
  b: ILoftComposition.IPart,
  isSelfMirroredX: (part: ILoftComposition.IPart) => boolean,
): boolean {
  if (a.solid !== b.solid) return false;
  if (isSameLoftFrame(a.frame, reflectLoftFrame(b.frame))) return true;
  return isSameLoftFrame(a.frame, b.frame) && isSelfMirroredX(a);
}

function areCutterTreesMirrored(
  a: ILoftComposition,
  b: ILoftComposition,
  isSelfMirroredX: (part: ILoftComposition.IPart) => boolean,
): boolean {
  if (a.type !== b.type) return false;
  if (a.type === "part") {
    return arePartsMirrored(a, b as ILoftComposition.IPart, isSelfMirroredX);
  }
  const blendB = b as ILoftComposition.IBlend;
  if (
    a.radius !== blendB.radius ||
    a.detail !== blendB.detail ||
    a.children.length !== blendB.children.length
  )
    return false;
  let exactOrder: boolean = true;
  for (let i: number = 0; i < a.children.length; ++i) {
    if (!areCutterTreesMirrored(a.children[i]!, blendB.children[i]!, isSelfMirroredX)) {
      exactOrder = false;
      break;
    }
  }
  if (exactOrder) return true;
  if (a.type === "union" && a.children.length === 2) {
    return (
      areCutterTreesMirrored(a.children[0]!, blendB.children[1]!, isSelfMirroredX) &&
      areCutterTreesMirrored(a.children[1]!, blendB.children[0]!, isSelfMirroredX)
    );
  }
  return false;
}

function areCutterListsMirrored(
  a: readonly ILoftComposition[],
  b: readonly ILoftComposition[],
  isSelfMirroredX: (part: ILoftComposition.IPart) => boolean,
): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    if (!areCutterTreesMirrored(a[i]!, b[i]!, isSelfMirroredX)) return false;
  }
  return true;
}

function areNearJoinsMirrored(
  a: readonly Parameters<typeof readLoftBeside>[0]["joins"][number][],
  b: readonly Parameters<typeof readLoftBeside>[0]["joins"][number][],
  isSelfMirroredX: (part: ILoftComposition.IPart) => boolean,
): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    const ja = a[i]!;
    const jb = b[i]!;
    if (
      ja.width !== jb.width ||
      ja.cell !== jb.cell ||
      !arePartsMirrored(ja.part, jb.part, isSelfMirroredX) ||
      !areCutterListsMirrored(ja.cuts, jb.cuts, isSelfMirroredX)
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Certify that a placed solid is its own mirror image across `x = 0`
 * (every vertex `(x, y, z)` and normal `(nx, ny, nz)` matches `(-x, y, z)` / `(-nx, ny, nz)`
 * and every triangle `(a, b, c)` has a reversed mirror triangle `(a', c', b')`).
 */
function certifySelfMirroredX(part: ILoftComposition.IPart): boolean {
  const box = worldBoxOf(part);
  const scale: number = Math.max(
    1,
    Math.abs(box[0]),
    Math.abs(box[1]),
    Math.abs(box[2]),
    Math.abs(box[3]),
    Math.abs(box[4]),
    Math.abs(box[5]),
  );
  if (Math.abs(box[0] + box[3]) > 1e-9 * scale) return false;
  const { solid: { positions, normals, triangles }, frame } = part;
  const vertexCount: number = positions.length / 3;
  if (vertexCount === 0) return true;
  const posTol: number = 1e-10 * scale;
  const normTol: number = 1e-9;
  const cell: number = 1e-5 * scale;
  const invCell: number = 1 / cell;
  const wx: Float64Array = new Float64Array(vertexCount);
  const wy: Float64Array = new Float64Array(vertexCount);
  const wz: Float64Array = new Float64Array(vertexCount);
  const wnx: Float64Array = new Float64Array(vertexCount);
  const wny: Float64Array = new Float64Array(vertexCount);
  const wnz: Float64Array = new Float64Array(vertexCount);
  const buckets: Map<string, number[]> = new Map();
  const canon: Int32Array = new Int32Array(vertexCount);
  let nextCanon: number = 0;

  for (let v: number = 0; v < vertexCount; ++v) {
    const o: number = 3 * v;
    const [px, py, pz] = frame === null
      ? [positions[o]!, positions[o + 1]!, positions[o + 2]!]
      : leaveLoftFrame(frame, positions[o]!, positions[o + 1]!, positions[o + 2]!);
    const [nx, ny, nz] = frame === null
      ? [normals[o]!, normals[o + 1]!, normals[o + 2]!]
      : turnLoftFrame(frame, normals[o]!, normals[o + 1]!, normals[o + 2]!);
    wx[v] = px;
    wy[v] = py;
    wz[v] = pz;
    wnx[v] = nx;
    wny[v] = ny;
    wnz[v] = nz;
    const bx: number = Math.floor(px * invCell);
    const by: number = Math.floor(py * invCell);
    const bz: number = Math.floor(pz * invCell);
    // Assign canonical ID shared by coincident position+normal vertices.
    let matched: number = -1;
    for (let dx: number = -1; dx <= 1 && matched === -1; ++dx) {
      if (dx === -1 && px - bx * cell > posTol) continue;
      if (dx === 1 && (bx + 1) * cell - px > posTol) continue;
      for (let dy: number = -1; dy <= 1 && matched === -1; ++dy) {
        if (dy === -1 && py - by * cell > posTol) continue;
        if (dy === 1 && (by + 1) * cell - py > posTol) continue;
        for (let dz: number = -1; dz <= 1 && matched === -1; ++dz) {
          if (dz === -1 && pz - bz * cell > posTol) continue;
          if (dz === 1 && (bz + 1) * cell - pz > posTol) continue;
          const list = buckets.get(`${bx + dx},${by + dy},${bz + dz}`);
          if (list === undefined) continue;
          for (let k: number = 0; k < list.length; ++k) {
            const u: number = list[k]!;
            if (
              Math.abs(wx[u]! - px) <= posTol &&
              Math.abs(wy[u]! - py) <= posTol &&
              Math.abs(wz[u]! - pz) <= posTol &&
              Math.abs(wnx[u]! - nx) <= normTol &&
              Math.abs(wny[u]! - ny) <= normTol &&
              Math.abs(wnz[u]! - nz) <= normTol
            ) {
              matched = canon[u]!;
              break;
            }
          }
        }
      }
    }
    if (matched !== -1) {
      canon[v] = matched;
    } else {
      canon[v] = nextCanon++;
      const key: string = `${bx},${by},${bz}`;
      const list = buckets.get(key);
      if (list !== undefined) list.push(v);
      else buckets.set(key, [v]);
    }
  }

  const mirrorCanon: Int32Array = new Int32Array(nextCanon).fill(-1);
  for (let v: number = 0; v < vertexCount; ++v) {
    const c: number = canon[v]!;
    if (mirrorCanon[c] !== -1) continue;
    const mx: number = -wx[v]!;
    const my: number = wy[v]!;
    const mz: number = wz[v]!;
    const mnx: number = -wnx[v]!;
    const mny: number = wny[v]!;
    const mnz: number = wnz[v]!;
    const bx: number = Math.floor(mx * invCell);
    const by: number = Math.floor(my * invCell);
    const bz: number = Math.floor(mz * invCell);
    let found: number = -1;
    for (let dx: number = -1; dx <= 1 && found === -1; ++dx) {
      if (dx === -1 && mx - bx * cell > posTol) continue;
      if (dx === 1 && (bx + 1) * cell - mx > posTol) continue;
      for (let dy: number = -1; dy <= 1 && found === -1; ++dy) {
        if (dy === -1 && my - by * cell > posTol) continue;
        if (dy === 1 && (by + 1) * cell - my > posTol) continue;
        for (let dz: number = -1; dz <= 1 && found === -1; ++dz) {
          if (dz === -1 && mz - bz * cell > posTol) continue;
          if (dz === 1 && (bz + 1) * cell - mz > posTol) continue;
          const list = buckets.get(`${bx + dx},${by + dy},${bz + dz}`);
          if (list === undefined) continue;
          for (let k: number = 0; k < list.length; ++k) {
            const u: number = list[k]!;
            if (
              Math.abs(wx[u]! - mx) <= posTol &&
              Math.abs(wy[u]! - my) <= posTol &&
              Math.abs(wz[u]! - mz) <= posTol &&
              Math.abs(wnx[u]! - mnx) <= normTol &&
              Math.abs(wny[u]! - mny) <= normTol &&
              Math.abs(wnz[u]! - mnz) <= normTol
            ) {
              found = canon[u]!;
              break;
            }
          }
        }
      }
    }
    if (found === -1) return false;
    mirrorCanon[c] = found;
    mirrorCanon[found] = c;
  }

  // Verify 1-to-1 reversed mirror triangle multiset using canonical cyclic keys.
  const triKey = (a: number, b: number, c: number): string =>
    a <= b && a <= c
      ? `${a},${b},${c}`
      : b <= c
        ? `${b},${c},${a}`
        : `${c},${a},${b}`;
  const triCounts: Map<string, number> = new Map();
  for (let i: number = 0; i < triangles.length; i += 3) {
    const k: string = triKey(
      canon[triangles[i]!]!,
      canon[triangles[i + 1]!]!,
      canon[triangles[i + 2]!]!,
    );
    triCounts.set(k, (triCounts.get(k) ?? 0) + 1);
  }
  for (let i: number = 0; i < triangles.length; i += 3) {
    const k: string = triKey(
      mirrorCanon[canon[triangles[i]!]!]!,
      mirrorCanon[canon[triangles[i + 2]!]!]!,
      mirrorCanon[canon[triangles[i + 1]!]!]!,
    );
    const left: number = (triCounts.get(k) ?? 0) - 1;
    if (left < 0) return false;
    triCounts.set(k, left);
  }
  return true;
}

/** Maximum hash-table bucket count (`2^28`), preventing signed 32-bit shift overflow. */
const MAX_WELD_BUCKETS: number = 268435456;

/** Maximum chain probes before switching to exact O(N log N) lexicographic welding. */
const MAX_WELD_CHAIN: number = 16;

/**
 * Exact O(N log N) lexicographic fallback when a hash bucket chain exceeds
 * {@link MAX_WELD_CHAIN}, preserving exact IEEE-754 equality (`-0 === +0`)
 * and first-index representative selection.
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

function isSelfGuardedCut(
  cut: ILoftComposition,
  part: ILoftComposition.IPart,
): boolean {
  if (cut.type !== "difference" || cut.radius !== 0) return false;
  for (let i: number = 1; i < cut.children.length; ++i) {
    if (containsGuardingPart(cut.children[i]!, part)) {
      return true;
    }
  }
  return false;
}

/**
 * True when `node` is guaranteed to satisfy `d(node) <= 0` on every vertex of `part`:
 * either `part` itself (where `d = 0`), or any `union` containing such a child
 * (since `d(union(r, A, B)) <= min(d(A), d(B)) <= 0` for all `r >= 0`, covering
 * symmetric paired guards such as `difference(0, pair(earHollow), pair(ear))`).
 */
function containsGuardingPart(
  node: ILoftComposition,
  part: ILoftComposition.IPart,
): boolean {
  if (node.type === "part") {
    return node.solid === part.solid && isSameLoftFrame(node.frame, part.frame);
  }
  if (node.type === "union") {
    for (let i: number = 0; i < node.children.length; ++i) {
      if (containsGuardingPart(node.children[i]!, part)) return true;
    }
  }
  return false;
}
