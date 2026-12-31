import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftFrame } from "../loft-solid/ILoftFrame";
import { LOFT_ROOM } from "../loft-solid/LOFT_ROOM";
import { enterLoftFrame } from "../loft-solid/enterLoftFrame";
import { exactLoftWitness } from "../loft-solid/exactLoftWitness";
import { leaveLoftFrame } from "../loft-solid/leaveLoftFrame";
import { loftWitnessInReach } from "../loft-solid/loftWitnessInReach";
import { nearestLoftTriangle } from "../loft-solid/nearestLoftTriangle";
import { prepareLoftOwners } from "../loft-solid/prepareLoftOwners";
import { projectLoftTriangleExact } from "../loft-solid/projectLoftTriangleExact";
import { MESH_LEAF_SIZE } from "../mesh-query-hierarchy/MESH_LEAF_SIZE";
import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { ILoftAddedJoin } from "./ILoftAddedJoin";
import type { ILoftPairContext } from "./ILoftPairContext";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { ILoftTreeIndex } from "./ILoftTreeIndex";
import { certifyLoftFaceSeparation } from "./certifyLoftFaceSeparation";
import { loftNeighbourReach } from "./loftNeighbourReach";
import { prepareLoftHoldMinima } from "./prepareLoftHoldMinima";
import { prepareLoftPairContext } from "./prepareLoftPairContext";
import { prepareLoftTreeIndex } from "./prepareLoftTreeIndex";
import { reachLoftFace } from "./reachLoftFace";

/**
 * Report pairs for which a moved patch reaches a skin outside its saved neighbourhood.
 * The longest edge bounds all three corners for the broad search. At a hit
 * only the two edges from the tested corner determine how far its face extends,
 * and then the faces themselves are read.
 * A hit is a reason to contour again, not proof that the two surfaces intersect.
 * Skins closer than the width of their join blend, and those farther apart lie
 * closer than the cells can part.
 */
export function findAddedLoftJoins(
  net: ILoftSkinNet & { readonly source?: Float64Array }, tree: ILoftComposition, positions: Float64Array,
  source?: Iterable<number>, cut?: Float64Array, view: ILoftFrame | null = null,
  /** Index of the tree, where the caller has it. */
  index?: ILoftTreeIndex,
) {
  const added: string[][] = [];
  const addedWitnesses: ILoftAddedJoin[] = [];
  const outsideWitnesses: ILoftAddedJoin[] = [];
  const result = { added, addedWitnesses, outsideWitnesses };
  if (net.parts.length < 2) return result;
  const treeIndex: ILoftTreeIndex = index ?? prepareLoftTreeIndex(tree);
  const stands: readonly ILoftComposition.IPart[] = treeIndex.parts;
  const standIndices = new Map<ILoftComposition.IPart, number>();
  for (let i: number = 0; i < stands.length; ++i) standIndices.set(stands[i]!, i);
  const holdMinima: (Float64Array | null | undefined)[] = new Array<undefined>(stands.length);
  const holdMinimaOf = (part: ILoftComposition.IPart): Float64Array | null => {
    const idx: number | undefined = standIndices.get(part);
    if (idx === undefined) return prepareLoftHoldMinima(part.solid, part.holds);
    const saved: Float64Array | null | undefined = holdMinima[idx];
    if (saved !== undefined) return saved;
    const computed: Float64Array | null = prepareLoftHoldMinima(part.solid, part.holds);
    holdMinima[idx] = computed;
    return computed;
  };
  // Repeated leaves still participate in the ordered field. Only discount
  // a self-pair if it represented one surface in both compositions.
  const current: Int32Array = Int32Array.from(
    stands,
    prepareLoftOwners(stands),
  );
  const same = (a: number, b: number): boolean =>
    net.placements[a] === net.placements[b] && current[a] === current[b];
  if (stands.every((_, i: number): boolean => same(0, i))) return result;
  // A patch may move beyond its saved neighbours even on the original
  // surface. Within them an unchanged assembly cannot introduce a join.
  // The placement comparison also distinguishes copied and shared frames.
  const unchanged: boolean = current.every((first, i) => first === net.placements[i])
    && sameSource(net.source, source);
  const { count, indices, owners, near, starts, parts } = net;
  const spans = new Float64Array(count);
  const limits = new Float64Array(stands.length);
  const groups = stands.map((): number[] => []);
  // A saved neighbour may merely have been close. Only an edge between
  // owners proves a previous crossing. Read it from the whole source net:
  // fitted crossings omit edges on the reflected half.
  const joined = new Set<number>();
  for (let f = 0; f < indices.length; f += 3) {
    let size = 0;
    for (let j = 0; j < 3; ++j) {
      const a = indices[f + j]!;
      const b = indices[f + (j + 1) % 3]!;
      size = Math.max(size, edgeSquared(positions, a, b));
      // A closed net visits both orientations of each edge.
      if (owners[a]! < owners[b]!) joined.add(owners[a]! * stands.length + owners[b]!);
    }
    for (let j = 0; j < 3; ++j) {
      const id = indices[f + j]!;
      if (id < count) spans[id] = Math.max(spans[id]!, size);
    }
  }
  const boxes = stands.map(() => [
    Infinity,
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
    -Infinity,
  ]);
  for (let id = 0; id < count; ++id) {
    const owner = owners[id]!;
    const box = boxes[owner]!;
    groups[owner]!.push(id);
    spans[id] = Math.sqrt(spans[id]!);
    limits[owner] = Math.max(limits[owner]!, spans[id]!);
    for (let a = 0; a < 3; ++a) {
      const v = positions[3 * id + a]!;
      box[a] = Math.min(box[a]!, v);
      box[a + 3] = Math.max(box[a + 3]!, v);
    }
  }
  // The join belongs to a common ancestor. Its radius cannot exceed the
  // largest radius in the tree. Preserve the exact test's addition order
  // so the enlarged limits are monotone even at a rounded equality.
  let widest = 0;
  for (const radius of treeIndex.radii) widest = Math.max(widest, radius);
  let longest = 0;
  let coarsest = 0;
  const active: number[] = [];
  for (let i = 0; i < groups.length; ++i) {
    if (!groups[i]!.length) continue;
    active.push(i);
    longest = Math.max(longest, limits[i]!);
    coarsest = Math.max(coarsest, stands[i]!.solid.detail);
  }
  const hierarchy = active.length <= MESH_LEAF_SIZE ? undefined :
    buildMeshQueryHierarchy(active.map((owner) => {
      const box = boxes[owner]!;
      const low = box.slice(0, 3);
      const high = box.slice(3);
      return { owner, low, high, centre: low.map((v, k) => v / 2 + high[k]! / 2) };
    }));
  const hit = new Float64Array(3);
  const found = new Set<number>();
  const outside = new Set<number>();
  stands.forEach((part, other) => {
    const { bounds, rise, detail } = part.solid;
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (const i of [0, 3]) for (const j of [1, 4]) for (const k of [2, 5]) {
      const point = leaveLoftFrame(part.frame, bounds[i]!, bounds[j]!, bounds[k]!);
      for (let a = 0; a < 3; ++a) {
        low[a] = Math.min(low[a]!, point[a]!);
        high[a] = Math.max(high[a]!, point[a]!);
      }
    }
    const broad = longest + (widest + 2 * LOFT_ROOM * Math.max(detail, coarsest)) + rise;
    const candidates: number[] = [];
    if (hierarchy) {
      const stack = [hierarchy];
      while (stack.length) {
        const node = stack.pop()!;
        if (node.low[0]! > high[0]! + broad || node.high[0]! < low[0]! - broad ||
          node.low[1]! > high[1]! + broad || node.high[1]! < low[1]! - broad ||
          node.low[2]! > high[2]! + broad || node.high[2]! < low[2]! - broad) continue;
        if (node.type === "branch") stack.push(node.left, node.right);
        else for (const item of node.triangles) candidates.push(item.owner);
      }
      // The first added witness for each pair follows declaration order.
      candidates.sort((a, b) => a - b);
    }
    (hierarchy ? candidates : active).forEach((one) => {
      if (same(one, other)) return;
      const ids = groups[one]!;
      const pair = Math.min(one, other) * stands.length + Math.max(one, other);
      if (found.has(pair)) return;
      const cell = Math.max(detail, stands[one]!.solid.detail);
      const gap = 2 * LOFT_ROOM * cell;
      const box = boxes[one]!;
      const maximum = limits[one]! + (widest + gap) + rise;
      for (let a = 0; a < 3; ++a)
        if (box[a]! > high[a]! + maximum || box[a + 3]! < low[a]! - maximum)
          return;
      const width = treeIndex.joinWidth(one, other);
      const allowance = width + gap;
      const room = limits[one]! + allowance + rise;
      for (let a = 0; a < 3; ++a)
        if (
        box[a]! > high[a]! + room || box[a + 3]! < low[a]! - room
      )
        return;
      const crossed = joined.has(pair);
      let rejected = outside.has(pair);
      let pairContext: ILoftPairContext | undefined;
      const partOne = stands[one]!;
      // A face is read once for a pair, from the first of its corners that comes near.
      const clear = new Set<number>();
      let certifiedFace = false;
      const reachFaces = (id: number): NonNullable<ILoftAddedJoin["face"]> | null => {
        certifiedFace = false;
        for (let k = net.graph.starts[id]!; k < net.graph.starts[id + 1]!; ++k) {
          const offset = net.graph.incident[k]!;
          if (clear.has(offset)) continue;
          clear.add(offset);
          const v0 = indices[offset]!;
          const v1 = indices[offset + 1]!;
          const v2 = indices[offset + 2]!;
          const world0: readonly [number, number, number] = [positions[3 * v0]!, positions[3 * v0 + 1]!, positions[3 * v0 + 2]!];
          const world1: readonly [number, number, number] = [positions[3 * v1]!, positions[3 * v1 + 1]!, positions[3 * v1 + 2]!];
          const world2: readonly [number, number, number] = [positions[3 * v2]!, positions[3 * v2 + 1]!, positions[3 * v2 + 2]!];
          const local0 = enterLoftFrame(part.frame, world0[0], world0[1], world0[2]);
          const local1 = enterLoftFrame(part.frame, world1[0], world1[1], world1[2]);
          const local2 = enterLoftFrame(part.frame, world2[0], world2[1], world2[2]);
          const hitFace = reachLoftFace(part, [local0, local1, local2], allowance + rise);
          if (!hitFace) continue;
          pairContext ??= prepareLoftPairContext(tree, treeIndex, one, other, joined, holdMinimaOf);
          const allowNoBridge = !unchanged && !crossed && pairContext.pureUnionPath
            && faceOwnersKnow(owners, near, starts, count, one, other, v0, v1, v2);
          const allowDominators = !unchanged && !crossed && pairContext.lcaType === "union";
          if (
            certifyLoftFaceSeparation(
              tree,
              pairContext,
              partOne,
              part,
              [world0, world1, world2],
              hitFace.at,
              hitFace.distance,
              allowNoBridge,
              allowDominators,
            )
          ) {
            certifiedFace = true;
            continue;
          }
          return { ...hitFace, offset, at: leaveLoftFrame(part.frame, ...hitFace.at) };
        }
        return null;
      };
      for (const id of ids) {
        const span = spans[id]!;
        const limit = span + allowance;
        const [x, y, z] = [positions[3 * id]!, positions[3 * id + 1]!, positions[3 * id + 2]!];
        const band = limit + rise;
        if (x < low[0]! - band || x > high[0]! + band || y < low[1]! - band || y > high[1]! + band
          || z < low[2]! - band || z > high[2]! + band) continue;
        if ((unchanged || crossed) && knowsPart(near, starts, id, other))
          continue;
        // Keep the first broad hit for comparison. After its rejection
        // query the smaller ball directly, once per remaining vertex.
        const point = enterLoftFrame(part.frame, x, y, z);
        const tight = rejected ? cornerRadius(net, positions, id) : undefined;
        const triangle = nearestLoftTriangle(part, ...point, tight === undefined ? limit : tight + allowance, hit);
        if (triangle < 0) continue;
        const radius = tight ?? cornerRadius(net, positions, id);
        const reach = radius + allowance + rise;
        const distance = hit[0]! > 0 && hit[0]! < Infinity ? Math.sqrt(hit[0]!)
          : projectLoftTriangleExact(part.solid, triangle, ...point, undefined, true);
        // The nearest triangle to the same centre wins for either radius.
        // Compare its exact distance to the open bound without a second search.
        const far = !rejected && reach < band
          && !loftWitnessInReach(exactLoftWitness(part.solid, triangle, ...point), reach);
        const face = far ? null : reachFaces(id);
        if (!face && rejected) continue;
        if (!face && !far && certifiedFace) {
          rejected = true;
          outside.add(pair);
          continue;
        }
        const witness: ILoftAddedJoin = {
          vertex: id, owner: one, other, triangle, radius, span, width, gap, rise, reach, distance,
          near: !unchanged && !crossed && knowsPart(near, starts, id, other), joined: crossed, unchanged,
          originalReach: unchanged ? loftNeighbourReach(width, cell) + rise : null,
          ...(unchanged && cut ? { original: measureCut(net, cut, view, part, id, allowance) } : {}),
        };
        if (!face) {
          rejected = true;
          outside.add(pair);
          outsideWitnesses.push(witness);
          continue;
        }
        found.add(pair);
        addedWitnesses.push({ ...witness, face });
        added.push([parts[Math.min(one, other)]!, parts[Math.max(one, other)]!]);
        break;
      }
    });
  });
  return result;
}

/** Only the reported patches need the unbounded search. The nearest face can change during transfer. */
function measureCut(
  net: ILoftSkinNet, cut: Float64Array, view: ILoftFrame | null, part: ILoftComposition.IPart,
  id: number, allowance: number,
): NonNullable<ILoftAddedJoin["original"]> {
  const i = 3 * id;
  const point = enterLoftFrame(
    part.frame,
    ...enterLoftFrame(view, cut[i]!, cut[i + 1]!, cut[i + 2]!),
  );
  const triangle = nearestLoftTriangle(
    part,
    ...point,
    Infinity,
    new Float64Array(3),
  );
  if (triangle < 0)
    throw new Error("The unchanged part has no triangle for the original patch.");
  const radius = cornerRadius(net, cut, id);
  return {
    triangle,
    radius,
    reach: radius + allowance + part.solid.rise,
    distance: projectLoftTriangleExact(
      part.solid,
      triangle,
      ...point,
      undefined,
      true,
    ),
  };
}

function knowsPart(
  near: Int32Array,
  starts: Uint32Array,
  id: number,
  other: number,
): boolean {
  for (let k = starts[id]!; k < starts[id +
    1]!; ++k)
    if (near[k] === other) return true;
  return false;
}

function edgeSquared(
  positions: Float64Array,
  one: number,
  other: number,
): number {
  const a = 3 * one, b = 3 * other;
  const x = positions[a]! - positions[b]!;
  const y = positions[a + 1]! - positions[b + 1]!;
  const z = positions[a + 2]! - positions[b + 2]!;
  return x * x + y * y + z * z;
}

/** A ball centred at a vertex contains every incident face by convexity
 * once it contains each neighbour, even across the mirror plane. */
function cornerRadius(
  { graph, indices }: ILoftSkinNet,
  positions: Float64Array,
  id: number,
): number {
  let size = 0;
  for (let k = graph.starts[id]!; k < graph.starts[id + 1]!; ++k) {
    const f = graph.incident[k]!;
    for (let j = f; j < f + 3; ++j) {
      const other = indices[j]!;
      if (other !== id)
        size = Math.max(size, edgeSquared(positions, id, other));
    }
  }
  return Math.sqrt(size);
}

/** Every corner of the triangle owned by `one` must already carry `other` in its saved neighbourhood. */
function faceOwnersKnow(
  owners: Int32Array,
  near: Int32Array,
  starts: Uint32Array,
  count: number,
  one: number,
  other: number,
  v0: number,
  v1: number,
  v2: number,
): boolean {
  for (const v of [v0, v1, v2]) {
    if (owners[v] !== one) continue;
    if (v >= count || !knowsPart(near, starts, v, other)) return false;
  }
  return true;
}

function sameSource(
  saved: Float64Array | undefined,
  source: Iterable<number> | undefined,
): boolean {
  if (!saved || !source) return false;
  let i: number = 0;
  for (const value of source) if (!Object.is(value, saved[i++])) return false;
  return i === saved.length;
}
