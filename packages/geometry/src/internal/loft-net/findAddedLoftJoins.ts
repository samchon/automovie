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
import type { ILoftAddedJoin } from "./ILoftAddedJoin";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import { loftNeighbourReach } from "./loftNeighbourReach";
import { measureLoftJoins } from "./measureLoftJoins";
import { reachLoftFace } from "./reachLoftFace";

/** Share of the gap that a face may come closer unseen. ESTIMATE: the gap allows for two cells, and what is left of it still parts two skins. */
const FINE: number = 0.1;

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
) {
  const added: string[][] = [];
  const addedWitnesses: ILoftAddedJoin[] = [];
  const outsideWitnesses: ILoftAddedJoin[] = [];
  const result = { added, addedWitnesses, outsideWitnesses };
  if (net.parts.length < 2) return result;
  const stands: ILoftComposition.IPart[] = [];
  const visit = (node: ILoftComposition): void => {
    if (node.type === "part") stands.push(node);
    else node.children.forEach(visit);
  };
  visit(tree);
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
  const widths = measureLoftJoins(tree);
  const spans = new Float64Array(count);
  const limits = new Float64Array(stands.length);
  const groups = stands.map((): number[] => []);
  for (let f = 0; f < indices.length; f += 3) {
    let size = 0;
    for (let j = 0; j < 3; ++j) {
      size =
        Math.max(size, edgeSquared(positions, indices[f + j]!, indices[f + (j + 1) % 3]!));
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
  const hit = new Float64Array(3);
  // A saved neighbour may merely have been close. Unless there was a
  // crossing, its first intersection is still a change of the net.
  const joined = new Set<number>();
  for (const { on } of net.crossings) for (const a of on) for (const b of on)
    if (a.part < b.part) joined.add(a.part * stands.length + b.part);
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
    groups.forEach((ids, one) => {
      if (!ids.length || same(one, other)) return;
      const pair = Math.min(one, other) * stands.length + Math.max(one, other);
      if (found.has(pair)) return;
      const cell = Math.max(detail, stands[one]!.solid.detail);
      const gap = 2 * LOFT_ROOM * cell;
      const width = widths[one]![other]!;
      const allowance = width + gap;
      const room = limits[one]! + allowance + rise;
      const box = boxes[one]!;
      for (let a = 0; a < 3; ++a)
        if (
        box[a]! > high[a]! + room || box[a + 3]! < low[a]! - room
      )
        return;
      const crossed = joined.has(pair);
      let rejected = outside.has(pair);
      // A face is read once for a pair, from the first of its corners that comes near.
      const clear = new Set<number>();
      const reachFaces = (id: number): NonNullable<ILoftAddedJoin["face"]> | null => {
        for (let k = net.graph.starts[id]!; k < net.graph.starts[id + 1]!; ++k) {
          const offset = net.graph.incident[k]!;
          if (clear.has(offset)) continue;
          clear.add(offset);
          const cornerOf = (j: number) => {
            const i = 3 * indices[offset + j]!;
            return enterLoftFrame(part.frame, positions[i]!, positions[i + 1]!, positions[i + 2]!);
          };
          const near = reachLoftFace(
            part, [cornerOf(0), cornerOf(1), cornerOf(2)], allowance + rise, FINE * gap,
          );
          if (near) return { ...near, offset, at: leaveLoftFrame(part.frame, ...near.at) };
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

function sameSource(
  saved: Float64Array | undefined,
  source: Iterable<number> | undefined,
): boolean {
  if (!saved || !source) return false;
  let i: number = 0;
  for (const value of source) if (!Object.is(value, saved[i++])) return false;
  return i === saved.length;
}
