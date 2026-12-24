import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import { segmentShare } from "../segment-geometry/segmentShare";
import type { IHermiteField } from "./IHermiteField";
import { fitHermiteField } from "./fitHermiteField";

/**
 * Fit one region's compactly supported field to its rest vertices.
 *
 * Derived: Vaillant et al. 2013, section 4.1. Centres are spread over the
 * region's vertices; at each end of the carrying bone segment that is a joint
 * with a neighbouring region, the region drops vertices whose projection on
 * the segment falls within `h = 0.05` of that end or beyond it, where the
 * neighbour's field takes over, and closes the end by one centre on the
 * segment's line, past the joint by the distance from the joint to the
 * region's nearest vertex, its normal along the segment outward. A free end,
 * such as a limb's tip, keeps its vertices and needs no closure. The support
 * radius is the largest distance from the segment, or from the centres' mean
 * without one, to a sampled centre.
 *
 * Own: farthest-point sampling stands for the paper's Poisson disk sampling;
 * both spread the centres evenly, and farthest-point sampling is
 * deterministic.
 *
 * @param positions Rest positions, `[x, y, z, ...]`, metres.
 * @param normals Rest unit vertex normals, laid out as `positions`.
 * @param vertices The region's vertices.
 * @param segment The bone segment `[x0, y0, z0, x1, y1, z1]` that carries
 *   the region, or null for a closed part.
 * @param joined Whether the segment's start and end are joints with a
 *   neighbouring region.
 * @param samples How many vertices to sample, before the closing centres.
 * @returns The region's field, or null when too few vertices remain or the
 *   centres leave the fit singular.
 */
export function fitImplicitRegion(
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
  vertices: ArrayLike<number>,
  segment: ArrayLike<number> | null,
  joined: readonly [boolean, boolean],
  samples: number,
): IAutoMovieImplicitRegion | null {
  const kept: number[] = [];
  const axis: number[] = [0, 0, 0];
  let length2: number = 0;
  if (segment !== null) {
    for (let k: number = 0; k < 3; ++k) axis[k] = segment[3 + k]! - segment[k]!;
    length2 = axis[0]! ** 2 + axis[1]! ** 2 + axis[2]! ** 2;
  }
  for (let at: number = 0; at < vertices.length; ++at) {
    const v: number = vertices[at]!;
    if (segment !== null && length2 > 0) {
      const along: number =
        ((positions[3 * v]! - segment[0]!) * axis[0]! +
          (positions[3 * v + 1]! - segment[1]!) * axis[1]! +
          (positions[3 * v + 2]! - segment[2]!) * axis[2]!) /
        length2;
      if ((joined[0] && along <= CULL) || (joined[1] && along >= 1 - CULL))
        continue;
    }
    kept.push(v);
  }
  if (kept.length < 4) return null;

  // Farthest-point sampling, from the vertex farthest from the vertices' mean,
  // so the field follows from the surface and not from its numbering. A
  // symmetric surface holds many vertices at one distance. Distances closer
  // than their rounding count as equal and the first vertex takes them, so the
  // same surface moved elsewhere keeps its samples. Pack kept positions into a
  // flat Float64Array so inner passes avoid polymorphic ArrayLike reads.
  const keptCount: number = kept.length;
  const keptPos: Float64Array = new Float64Array(3 * keptCount);
  const middle: number[] = [0, 0, 0];
  let scale: number = 0;
  for (let at: number = 0; at < keptCount; ++at)
    for (let k: number = 0; k < 3; ++k) {
      const place: number = positions[3 * kept[at]! + k]!;
      keptPos[3 * at + k] = place;
      middle[k] = middle[k]! + place / keptCount;
      scale = Math.max(scale, Math.abs(place));
    }
  // The mean's rounding: one unit of the largest coordinate per addition, on
  // three axes and both compared distances.
  const slack: number = 4 * keptCount * Number.EPSILON * scale;
  let lastIdx: number = 0;
  let farthest: number = -1;
  for (let at: number = 0; at < keptCount; ++at) {
    const distance: number = Math.hypot(
      keptPos[3 * at]! - middle[0]!,
      keptPos[3 * at + 1]! - middle[1]!,
      keptPos[3 * at + 2]! - middle[2]!,
    );
    if (distance > farthest + slack) [farthest, lastIdx] = [distance, at];
  }
  // A squared distance's rounding: twice the distance, at most twice the reach
  // from the mean, times the coordinates' rounding on both compared sides.
  const slack2: number = 16 * Number.EPSILON * scale * farthest;
  const chosen: number[] = [kept[lastIdx]!];
  const nearest: Float64Array = new Float64Array(keptCount).fill(Infinity);
  const sampleLimit: number = Math.min(samples, keptCount);
  while (chosen.length < sampleLimit) {
    const lo: number = 3 * lastIdx;
    const lx: number = keptPos[lo]!;
    const ly: number = keptPos[lo + 1]!;
    const lz: number = keptPos[lo + 2]!;
    let farthestIdx: number = -1;
    let reach: number = -1;
    let o: number = 0;
    for (let at: number = 0; at < keptCount; ++at) {
      const dx: number = keptPos[o]! - lx;
      const dy: number = keptPos[o + 1]! - ly;
      const dz: number = keptPos[o + 2]! - lz;
      o += 3;
      const distance2: number = dx * dx + dy * dy + dz * dz;
      let cur: number = nearest[at]!;
      if (distance2 < cur) {
        cur = distance2;
        nearest[at] = cur;
      }
      if (cur > reach + slack2) {
        reach = cur;
        farthestIdx = at;
      }
    }
    if (reach <= 0) break;
    lastIdx = farthestIdx;
    chosen.push(kept[farthestIdx]!);
  }

  const centres: number[] = [];
  const centreNormals: number[] = [];
  for (const v of chosen) {
    centres.push(
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
    );
    centreNormals.push(
      normals[3 * v]!,
      normals[3 * v + 1]!,
      normals[3 * v + 2]!,
    );
  }
  if (segment !== null && length2 > 0) {
    const length: number = Math.sqrt(length2);
    const ux: number = axis[0]! / length;
    const uy: number = axis[1]! / length;
    const uz: number = axis[2]! / length;
    // Build an orthonormal basis (t1, t2) perpendicular to the segment axis.
    const refX: number = Math.abs(ux) < 0.9 ? 1 : 0;
    const refY: number = Math.abs(ux) < 0.9 ? 0 : 1;
    const t1RawX: number = uy * 0 - uz * refY;
    const t1RawY: number = uz * refX - ux * 0;
    const t1RawZ: number = ux * refY - uy * refX;
    const t1Len: number = Math.hypot(t1RawX, t1RawY, t1RawZ);
    const t1x: number = t1RawX / t1Len;
    const t1y: number = t1RawY / t1Len;
    const t1z: number = t1RawZ / t1Len;
    const t2x: number = uy * t1z - uz * t1y;
    const t2y: number = uz * t1x - ux * t1z;
    const t2z: number = ux * t1y - uy * t1x;

    // Close each joined cut end on its cut plane (Vaillant et al. 2013,
    // section 4.1): place a cap centre at the cut rim's centroid plus an
    // inner ring sampled from the cut-boundary loop sectors, all with outward
    // normal along the bone axis. A single axial point leaves an open annulus
    // that balloons past the joint cut; closing the loop bounds the field
    // cleanly at the cut plane.
    for (const [end, sign, cutAlong] of [
      [0, -1, CULL],
      [3, 1, 1 - CULL],
    ] as const) {
      if (!joined[end === 0 ? 0 : 1]) continue;
      const ox: number = sign * ux;
      const oy: number = sign * uy;
      const oz: number = sign * uz;
      const planeX: number = segment[0]! + cutAlong * axis[0]!;
      const planeY: number = segment[1]! + cutAlong * axis[1]!;
      const planeZ: number = segment[2]! + cutAlong * axis[2]!;

      // Collect cut-boundary kept vertices near `cutAlong` (within 0.08 or
      // closest band if sparse) to find the cap centroid and radial profile.
      let minDelta: number = Infinity;
      for (const v of kept) {
        const along: number =
          ((positions[3 * v]! - segment[0]!) * axis[0]! +
            (positions[3 * v + 1]! - segment[1]!) * axis[1]! +
            (positions[3 * v + 2]! - segment[2]!) * axis[2]!) /
          length2;
        const delta: number = Math.abs(along - cutAlong);
        if (delta < minDelta) minDelta = delta;
      }
      const band: number = Math.max(0.08, minDelta + 0.04);
      let cx: number = 0;
      let cy: number = 0;
      let cz: number = 0;
      let rimCount: number = 0;
      const rim: number[] = [];
      for (const v of kept) {
        const along: number =
          ((positions[3 * v]! - segment[0]!) * axis[0]! +
            (positions[3 * v + 1]! - segment[1]!) * axis[1]! +
            (positions[3 * v + 2]! - segment[2]!) * axis[2]!) /
          length2;
        if (Math.abs(along - cutAlong) > band) continue;
        // Project onto the cut plane.
        const proj: number = (along - cutAlong) * length;
        const rx: number = positions[3 * v]! - proj * ux;
        const ry: number = positions[3 * v + 1]! - proj * uy;
        const rz: number = positions[3 * v + 2]! - proj * uz;
        cx += rx;
        cy += ry;
        cz += rz;
        rim.push(rx, ry, rz);
        ++rimCount;
      }
      if (rimCount === 0) {
        cx = planeX;
        cy = planeY;
        cz = planeZ;
      } else {
        cx /= rimCount;
        cy /= rimCount;
        cz /= rimCount;
      }

      const capPoints: [number, number, number][] = [[cx, cy, cz]];
      // Divide the cut-boundary loop into 6 angular sectors and place one
      // half-radius cap centre per populated sector.
      const SECTORS: number = 6;
      const sectorR: Float64Array = new Float64Array(SECTORS);
      const sectorN: Int32Array = new Int32Array(SECTORS);
      let meanR: number = 0;
      for (let i: number = 0; i < rim.length; i += 3) {
        const dx: number = rim[i]! - cx;
        const dy: number = rim[i + 1]! - cy;
        const dz: number = rim[i + 2]! - cz;
        const uCoord: number = dx * t1x + dy * t1y + dz * t1z;
        const vCoord: number = dx * t2x + dy * t2y + dz * t2z;
        const r: number = Math.hypot(uCoord, vCoord);
        meanR += r;
        if (r > 1e-5) {
          let angle: number = Math.atan2(vCoord, uCoord);
          if (angle < 0) angle += 2 * Math.PI;
          const s: number = Math.min(
            SECTORS - 1,
            Math.floor((angle / (2 * Math.PI)) * SECTORS),
          );
          sectorR[s] = sectorR[s]! + r;
          sectorN[s] = sectorN[s]! + 1;
        }
      }
      if (rimCount > 0) meanR /= rimCount;
      const minSep2: number = (0.2 * meanR) ** 2;
      if (meanR > 1e-4) {
        for (let s: number = 0; s < SECTORS; ++s) {
          const r: number =
            sectorN[s]! > 0 ? sectorR[s]! / sectorN[s]! : meanR;
          const angle: number = ((s + 0.5) / SECTORS) * 2 * Math.PI;
          const halfR: number = 0.5 * r;
          const px: number =
            cx + halfR * (Math.cos(angle) * t1x + Math.sin(angle) * t2x);
          const py: number =
            cy + halfR * (Math.cos(angle) * t1y + Math.sin(angle) * t2y);
          const pz: number =
            cz + halfR * (Math.cos(angle) * t1z + Math.sin(angle) * t2z);
          let clear: boolean = true;
          for (let j: number = 0; j < centres.length; j += 3) {
            const d2: number =
              (px - centres[j]!) ** 2 +
              (py - centres[j + 1]!) ** 2 +
              (pz - centres[j + 2]!) ** 2;
            if (d2 < minSep2) {
              clear = false;
              break;
            }
          }
          if (clear) capPoints.push([px, py, pz]);
        }
      }
      for (const [px, py, pz] of capPoints) {
        centres.push(px, py, pz);
        centreNormals.push(ox, oy, oz);
      }
    }
  }
  const field: IHermiteField | null = fitHermiteField(centres, centreNormals);
  if (field === null) return null;

  // The support radius: the farthest sampled centre from the segment, or from
  // the centres' mean.
  const mean: number[] = [0, 0, 0];
  for (const v of chosen)
    for (let k: number = 0; k < 3; ++k)
      mean[k] = mean[k]! + positions[3 * v +
      k]! / chosen.length;
  let radius: number = 0;
  for (const v of chosen) {
    let ox: number;
    let oy: number;
    let oz: number;
    if (segment !== null && length2 > 0) {
      const along: number = segmentShare(
        (positions[3 * v]! - segment[0]!) * axis[0]! +
          (positions[3 * v + 1]! - segment[1]!) * axis[1]! +
          (positions[3 * v + 2]! - segment[2]!) * axis[2]!,
        length2,
      );
      ox = segment[0]! + along * axis[0]!;
      oy = segment[1]! + along * axis[1]!;
      oz = segment[2]! + along * axis[2]!;
    } else {
      ox = mean[0]!;
      oy = mean[1]!;
      oz = mean[2]!;
    }
    radius = Math.max(
      radius,
      Math.hypot(
        positions[3 * v]! - ox,
        positions[3 * v + 1]! - oy,
        positions[3 * v + 2]! - oz,
      ),
    );
  }
  const bounds: number[] = [
    Infinity,
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
    -Infinity,
  ];
  for (let at: number = 0; at < centres.length; at += 3)
    for (let k: number = 0; k < 3; ++k) {
      bounds[k] = Math.min(bounds[k]!, centres[at + k]! - radius);
      bounds[3 + k] = Math.max(bounds[3 + k]!, centres[at + k]! + radius);
    }
  return {
    centres: Array.from(field.centres),
    alphas: Array.from(field.alphas),
    betas: Array.from(field.betas),
    radius,
    bounds,
  };
}

/** Derived: Vaillant et al. 2013, section 4.1, `h = 0.05`. */
const CULL: number = 0.05;
