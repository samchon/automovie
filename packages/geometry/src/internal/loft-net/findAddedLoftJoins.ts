import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import { LOFT_ROOM } from "../loft-solid/LOFT_ROOM";
import { enterLoftFrame } from "../loft-solid/enterLoftFrame";
import { leaveLoftFrame } from "../loft-solid/leaveLoftFrame";
import { nearestLoftTriangle } from "../loft-solid/nearestLoftTriangle";
import { prepareLoftOwners } from "../loft-solid/prepareLoftOwners";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import { measureLoftJoins } from "./measureLoftJoins";

/**
 * Report pairs for which a moved patch can reach a skin outside its saved neighbourhood.
 * Each triangle is within its longest edge of each corner. Test that ball against
 * the other skin, including its rise, the width of the join and the gap it can fill.
 * A hit is a reason to contour again, not proof that the two surfaces intersect.
 */
export function findAddedLoftJoins(
  net: ILoftSkinNet & { readonly source?: Float64Array }, tree: ILoftComposition, positions: Float64Array,
  source?: Iterable<number>,
): string[][] {
  if (net.parts.length < 2) return [];
  const stands: ILoftComposition.IPart[] = [];
  const visit = (node: ILoftComposition): void => {
    if (node.type === "part") stands.push(node);
    else node.children.forEach(visit);
  };
  visit(tree);
  // Repeated leaves still participate in the ordered field. Only discount
  // a self-pair if it represented one surface in both compositions.
  const current: Int32Array = Int32Array.from(stands, prepareLoftOwners(stands));
  const same = (a: number, b: number): boolean =>
    net.placements[a] === net.placements[b] && current[a] === current[b];
  if (stands.every((_, i: number): boolean => same(0, i))) return [];
  // A patch may move beyond its saved neighbours even on the original
  // surface. Within them an unchanged assembly cannot introduce a join.
  // The placement comparison also distinguishes copied and shared frames.
  const unchanged: boolean = current.every((first, i) => first === net.placements[i])
    && sameSource(net.source, source);
  const { count, indices, owners, near, starts, parts } = net;
  const widths = measureLoftJoins(tree);
  const radii = new Float64Array(count);
  const limits = new Float64Array(stands.length);
  const groups = stands.map((): number[] => []);
  for (let f = 0; f < indices.length; f += 3) {
    let size = 0;
    for (let j = 0; j < 3; ++j) {
      const a = 3 * indices[f + j]!;
      const b = 3 * indices[f + (j + 1) % 3]!;
      const x = positions[a]! - positions[b]!;
      const y = positions[a + 1]! - positions[b + 1]!;
      const z = positions[a + 2]! - positions[b + 2]!;
      size = Math.max(size, x * x + y * y + z * z);
    }
    for (let j = 0; j < 3; ++j) {
      const id = indices[f + j]!;
      if (id < count) radii[id] = Math.max(radii[id]!, size);
    }
  }
  const boxes = stands.map(() => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  for (let id = 0; id < count; ++id) {
    const owner = owners[id]!;
    const box = boxes[owner]!;
    groups[owner]!.push(id);
    radii[id] = Math.sqrt(radii[id]!);
    limits[owner] = Math.max(limits[owner]!, radii[id]!);
    for (let a = 0; a < 3; ++a) {
      const v = positions[3 * id + a]!;
      box[a] = Math.min(box[a]!, v);
      box[a + 3] = Math.max(box[a + 3]!, v);
    }
  }
  const result: string[][] = [];
  const hit = new Float64Array(3);
  // A saved neighbour may merely have been close. Unless there was a
  // crossing, its first intersection is still a change of the net.
  const joined = new Set<number>();
  for (const { on } of net.crossings) for (const a of on) for (const b of on)
    if (a.part < b.part) joined.add(a.part * stands.length + b.part);
  const found = new Set<number>();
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
      const gap = 2 * LOFT_ROOM * Math.max(detail, stands[one]!.solid.detail);
      const reach = widths[one]![other]! + gap;
      const room = limits[one]! + reach + rise;
      const box = boxes[one]!;
      for (let a = 0; a < 3; ++a) if (box[a]! > high[a]! + room || box[a + 3]! < low[a]! - room) return;
      for (const id of ids) {
        const limit = radii[id]! + reach;
        const [x, y, z] = [positions[3 * id]!, positions[3 * id + 1]!, positions[3 * id + 2]!];
        const band = limit + rise;
        if (x < low[0]! - band || x > high[0]! + band || y < low[1]! - band || y > high[1]! + band
          || z < low[2]! - band || z > high[2]! + band) continue;
        let known = false;
        if (unchanged || joined.has(pair)) for (let k = starts[id]!; k < starts[id + 1]!; ++k) if (near[k] === other) known = true;
        if (known || nearestLoftTriangle(part, ...enterLoftFrame(part.frame, x, y, z), limit, hit) < 0) continue;
        found.add(pair);
        result.push([parts[Math.min(one, other)]!, parts[Math.max(one, other)]!]);
        break;
      }
    });
  });
  return result;
}

function sameSource(saved: Float64Array | undefined, source: Iterable<number> | undefined): boolean {
  if (!saved || !source) return false;
  let i: number = 0;
  for (const value of source) if (!Object.is(value, saved[i++])) return false;
  return i === saved.length;
}
