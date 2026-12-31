import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { squareOf } from "../scalar-arithmetic/squareOf";
import { segmentShare } from "../segment-geometry/segmentShare";
import type { IHermiteField } from "./IHermiteField";
import { centreSpacing } from "./centreSpacing";
import { fitHermiteField } from "./fitHermiteField";
import { spreadCap } from "./spreadCap";

/**
 * Fit one region's compactly supported field to its rest vertices.
 *
 * Derived: Vaillant et al. 2013, section 4.1. Centres are spread over the
 * region's vertices; at each end of the carrying bone segment that is a joint
 * with a neighbouring region, the region drops vertices whose projection on
 * the segment falls within `cut` of that end or beyond it, where the
 * neighbour's field takes over, and closes the end by a flat cap on that plane,
 * its normals along the segment outward. A free end,
 * such as a limb's tip, keeps its vertices and needs no closure. The support
 * radius is the largest distance from the segment, or from the centres' mean
 * without one, to a sampled centre.
 *
 * Own: farthest-point sampling stands for the paper's Poisson disk sampling;
 * both spread the centres evenly, and farthest-point sampling is
 * deterministic. The paper closes an end by one point past the joint. The cap
 * holds points as far apart as the samples, so it follows the size and the
 * density of any region.
 *
 * @param positions Rest positions, `[x, y, z, ...]`, metres.
 * @param normals Rest unit vertex normals, laid out as `positions`.
 * @param vertices The region's vertices.
 * @param segment The bone segment `[x0, y0, z0, x1, y1, z1]` that carries
 *   the region, or null for a closed part.
 * @param joined Whether the segment's start and end are joints with a
 *   neighbouring region.
 * @param samples How many vertices to sample, before the closing centres.
 * @param cut Share of the segment that is cut off at a joined end, the paper's
 *   `h`. At zero the region ends at the joint itself.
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
  cut: number = 0,
): IAutoMovieImplicitRegion | null {
  const kept: number[] = [];
  const axis: number[] = [0, 0, 0];
  let length2: number = 0;
  if (segment !== null) {
    for (let k: number = 0; k < 3; ++k) axis[k] = segment[3 + k]! - segment[k]!;
    length2 = squareOf(axis[0]!) + squareOf(axis[1]!) + squareOf(axis[2]!);
  }
  for (let at: number = 0; at < vertices.length; ++at) {
    const v: number = vertices[at]!;
    if (segment !== null && length2 > 0) {
      const along: number =
        ((positions[3 * v]! - segment[0]!) * axis[0]! +
          (positions[3 * v + 1]! - segment[1]!) * axis[1]! +
          (positions[3 * v + 2]! - segment[2]!) * axis[2]!) /
        length2;
      if ((joined[0] && along <= cut) || (joined[1] && along >= 1 - cut))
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
  const origin = 3 * kept[0]!;
  let scale: number = 0;
  for (let at: number = 0; at < keptCount; ++at)
    for (let k: number = 0; k < 3; ++k) {
      const place = positions[3 * kept[at]! + k]! - positions[origin + k]!;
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
    const distance: number = hypotBinary64(
      keptPos[3 * at]! - middle[0]!,
      keptPos[3 * at + 1]! - middle[1]!,
      keptPos[3 * at + 2]! - middle[2]!,
    );
    if (farthest < 0 || distance > farthest + slack) [farthest, lastIdx] = [distance, at];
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
      if (farthestIdx < 0 || cur > reach + slack2) {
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
    // Close each joined cut end on its cut plane (Vaillant et al. 2013,
    // section 4.1) by a flat cap, sampled as densely as the surface. A single
    // point there would leave an open annulus that balloons past the cut.
    const spacing: number = centreSpacing(centres);
    for (const [end, sign, plane] of [
      [0, -1, cut],
      [1, 1, 1 - cut],
    ] as const) {
      if (!joined[end]) continue;
      // How far each kept vertex lies past the cut plane.
      const past: number[] = kept.map(
        (v: number): number =>
          (positions[3 * v]! - segment[0]!) * ux +
          (positions[3 * v + 1]! - segment[1]!) * uy +
          (positions[3 * v + 2]! - segment[2]!) * uz -
          plane * length,
      );
      const least: number = past.reduce(
        (near: number, far: number): number => Math.min(near, Math.abs(far)),
        Infinity,
      );
      const rim: number[] = [];
      kept.forEach((v: number, at: number): void => {
        const far: number = past[at]!;
        if (Math.abs(far) <= least + spacing)
          rim.push(
            positions[3 * v]! - far * ux,
            positions[3 * v + 1]! - far * uy,
            positions[3 * v + 2]! - far * uz,
          );
      });
      for (const place of spreadCap(rim, centres, spacing)) centres.push(place);
      while (centreNormals.length < centres.length)
        centreNormals.push(sign * ux, sign * uy, sign * uz);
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
      hypotBinary64(
        positions[3 * v]! - ox,
        positions[3 * v + 1]! - oy,
        positions[3 * v + 2]! - oz,
      ),
    );
  }
  // The distance between far centres can overflow, and such a field has no scale.
  if (radius <= 0 || radius === Infinity) return null;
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
    fit: {
      segment: segment === null ? null : Array.from(segment),
      joined: [joined[0], joined[1]],
      samples,
      cut,
    },
    centres: Array.from(field.centres),
    alphas: Array.from(field.alphas),
    betas: Array.from(field.betas),
    radius,
    bounds,
  };
}
