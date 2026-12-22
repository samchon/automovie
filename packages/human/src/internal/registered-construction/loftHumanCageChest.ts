import { AutoMovieGeometrySweep } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanTrunkFeatureProfileBump } from "../trunk/trunk-feature-profile/humanTrunkFeatureProfileBump";
import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageSurface } from "./IHumanCageSurface";

/**
 * The footprint describes a relief on the rib cage. Its superior and
 * inferior contacts can extend well beyond the opening in the control
 * lattice. Apply the same dome to the surrounding wall and the inset
 * panel in one chart so the footprint never doubles back through it.
 */
export function loftHumanCageChest(
  cage: IHumanCage,
  trunk: Pick<IHumanCageSurface, "at">,
  source: Pick<IHumanCageSurface, "at" | "site" | "end">,
  rim: number[],
  ribs: number[][],
): void {
  const foot = source.site("footprint");
  const tip = source.at(source.end, 0);
  const [x, y, z] = tip.point;
  const side = Math.sign(z);
  const top = source.at(foot, 0).point[1] - y;
  const bottom = y - source.at(foot, Math.PI).point[1];
  const a = source.at(foot, Math.PI / 2).point[2] - z;
  const b = source.at(foot, 3 * Math.PI / 2).point[2] - z;
  const left = Math.max(a, b);
  const right = -Math.min(a, b);
  if (top <= 0 || bottom <= 0 || left <= 0 || right <= 0 || side === 0)
    throw new RangeError("Invalid chest footprint.");

  // Locate the axis of the dome on the anterior half of the trunk.
  let lo = 0;
  let hi = Math.PI / 2;
  if (side * trunk.at(y, side * hi).point[2] <= Math.abs(z))
    throw new RangeError("Bust point lies outside the chest wall.");
  while (hi - lo > Number.EPSILON * Math.PI) {
    const mid = (lo + hi) / 2;
    if (side * trunk.at(y, side * mid).point[2] < Math.abs(z)) lo = mid;
    else hi = mid;
  }
  const centre = side * (lo + hi) / 2;
  const height = x - trunk.at(y, centre).point[0];
  function raise(point: AutoMovieVector3Tuple): void {
    const dy = point[1] - y;
    const dz = point[2] - z;
    const radius = Math.hypot(dy / (dy > 0 ? top : bottom), dz / (dz > 0 ? left : right));
    point[0] += height * humanTrunkFeatureProfileBump(radius);
  }
  for (const row of ribs)
    for (const id of row) {
      if (id < 0) continue;
      const vertex = cage.vertices[id]!;
      if (side * vertex.point[2] > 0 && Math.cos(vertex.phase) > 0) raise(vertex.point);
    }

  // Follow the same transverse rows as the rib cage. Contracting the
  // rectangular opening onto a pole pulls several long diagonals across
  // the superior fold. Refine across the wall instead, retaining every
  // original edge and the measured bust row through the apex.
  const read = (i: number) => cage.vertices[rim[i % rim.length]!]!;
  const width = rim.findIndex((_, i) => read(i).station !== read(0).station) - 1;
  const rows = rim.length / 2 - width;
  const level = (i: number) => read(width + i).station;
  const start = read(0).phase;
  const turn = read(width).phase - start;
  const span = Math.atan2(Math.sin(turn), Math.cos(turn));
  const mid = Math.atan2(Math.sin(centre - start), Math.cos(centre - start)) / span;
  let bust = 0;
  for (let i = 1; i <= rows; ++i)
    if (Math.abs(level(i) - y) < Math.abs(level(bust) - y)) bust = i;
  if (width <= 0 || mid <= 0 || mid >= 1 || bust <= 0 || bust >= rows)
    throw new RangeError("Chest apex outside the transverse lattice.");
  // Two doublings span the four trunk intervals with the same sixteen
  // intervals as the upper limb. Only the interior knot moves to the
  // measured apex. Both boundary meridians keep their original phase.
  const count = (i: number) => width << Math.min(i, rows - i, 2);
  const knot = Math.max(1, Math.min(count(bust) - 1, Math.round(mid * count(bust)))) / count(bust);
  const apex = cage.vertices.push(tip) - 1;
  function point(i: number, s: number, t: number): number {
    const j = i + t;
    if (j === 0) return rim[Math.round(s * width)]!;
    if (j === rows) return rim[2 * width + rows - Math.round(s * width)]!;
    if (s === 0) return rim[rim.length - j]!;
    if (s === 1) return rim[width + j]!;
    if (j === bust && s === knot) return apex;
    const h = level(i) + t * (level(i + 1) - level(i));
    const q = Math.min(j / bust, (rows - j) / (rows - bust));
    const w = Math.min(s / knot, (1 - s) / (1 - knot));
    const phase = start + span * (s + w * q * (mid - knot));
    const p = trunk.at(h, phase).point;
    raise(p);
    const radius = 1 - Math.min(q, w);
    const station = source.end - (source.end - foot) * radius * radius;
    const angle = Math.atan2((p[2] - z) * Math.sign(a), h - y);
    return cage.vertices.push({ point: p, station, phase: angle, owner: tip.owner }) - 1;
  }
  let lower = new Map<number, number>();
  for (let i = 0; i < rows; ++i) {
    const middle = new Map<number, number>();
    const upper = new Map<number, number>();
    for (const quad of AutoMovieGeometrySweep.layoutSurfaceTransition(count(i), count(i + 1), 1))
      cage.faces.push(quad.map(({ s, t }) => {
        const row = t === 0 ? lower : t === 1 ? upper : middle;
        if (!row.has(s)) row.set(s, point(i, s, t));
        return row.get(s)!;
      }));
    lower = upper;
  }
}
