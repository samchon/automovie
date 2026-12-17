import type { IAutoMovieVector3 } from "@automovie/interface";

import { samePose } from "../arm-trajectory/human-arm-trajectory-sweep/samePose";
import type { IHumanAuditPartnerPlaced } from "./IHumanAuditPartnerPlaced";
import type { IEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";

/**
 * Keep the first sample of each unchanged pair of poses and the segment
 * pairs whose bounding spheres could meet on this grid.
 *
 * FCL ae86ecd, math/bv/AABB-inl.h, AABB::overlap. Bound each sphere's
 * centre over the meeting samples. Compare the axis gaps with the same
 * sum of radii used by prepareEnteringPairWith. A separating axis rules
 * out both directions. This says nothing about times between samples.
 */
export function prepareHumanAuditPartnerGrid(
  one: IHumanAuditPartnerPlaced,
  other: IHumanAuditPartnerPlaced,
  meets: Uint8Array,
): { samples: number[]; forward: Uint8Array; backward: Uint8Array; moving: boolean } {
  const samples: number[] = [];
  const n: number = one.model.parts.length;
  const m: number = other.model.parts.length;
  const a: Float64Array = new Float64Array(6 * n);
  const b: Float64Array = new Float64Array(6 * m);
  let previous: number = -1;
  for (let k: number = 0; k < meets.length; ++k) {
    if (!meets[k]) continue;
    const x: IEnteringFrame = one.frames[k]!;
    const y: IEnteringFrame = other.frames[k]!;
    if (previous >= 0 &&
      unchanged(x, one.frames[previous]!) &&
      unchanged(y, other.frames[previous]!)) continue;
    samples.push(k);
    previous = k;
  }
  // Translate both sets of centres by the same origin at each sample.
  // Their simultaneous gaps are unchanged. The swept boxes no longer
  // grow just because both people travel together. Keep world bounds
  // when neither anchor follows the other.
  const first: number = samples[0] ?? -1;
  const moving: boolean = samples.some((k: number): boolean => {
    if (k === first) return false;
    const p: IAutoMovieVector3 | undefined = one.frames[first]!.placed[0]?.pose.position;
    const q: IAutoMovieVector3 | undefined = other.frames[first]!.placed[0]?.pose.position;
    if (!p || !q) return false;
    const u: IAutoMovieVector3 = one.frames[k]!.placed[0]!.pose.position;
    const v: IAutoMovieVector3 = other.frames[k]!.placed[0]!.pose.position;
    return (u.x - p.x) * (v.x - q.x) + (u.y - p.y) * (v.y - q.y) +
      (u.z - p.z) * (v.z - q.z) > 0;
  });
  for (const k of samples) {
    const x: IEnteringFrame = one.frames[k]!;
    const origin: IAutoMovieVector3 | undefined = moving
      ? x.placed[0]!.pose.position
      : undefined;
    extend(a, x.centres, k === first, origin);
    extend(b, other.frames[k]!.centres, k === first, origin);
  }
  const count: number = samples.length === 0 ? 0 : n * m;
  const forward: Uint8Array = new Uint8Array(count);
  const backward: Uint8Array = new Uint8Array(count);
  if (count !== 0)
    for (let i: number = 0; i < n; ++i)
      for (let j: number = 0; j < m; ++j) {
        const reach: number = one.model.parts[i]!.radius +
          other.model.parts[j]!.radius;
        const u: number = i * 6;
        const v: number = j * 6;
        if (a[u]! - b[v + 3]! > reach || b[v]! - a[u + 3]! > reach ||
          a[u + 1]! - b[v + 4]! > reach || b[v + 1]! - a[u + 4]! > reach ||
          a[u +
            2]! - b[v +
            5]! > reach || b[v +
            2]! - a[u +
            5]! > reach) continue;
        forward[i * m + j] = 1;
        backward[j * n + i] = 1;
      }
  return { samples, forward, backward, moving };
}

function unchanged(a: IEnteringFrame, b: IEnteringFrame): boolean {
  for (let i: number = 0; i < a.placed.length; ++i)
    if (!samePose(a.placed[i]!.pose, b.placed[i]!.pose)) return false;
  return true;
}

function extend(
  bounds: Float64Array,
  centres: readonly IAutoMovieVector3[],
  first: boolean,
  origin?: IAutoMovieVector3,
): void {
  for (let i: number = 0; i < centres.length; ++i) {
    const p: IAutoMovieVector3 = centres[i]!;
    const x: number = p.x - (origin?.x ?? 0);
    const y: number = p.y - (origin?.y ?? 0);
    const z: number = p.z - (origin?.z ?? 0);
    // Widen outwards to cover the rounded subtraction on every axis.
    const r: number = origin === undefined
      ? 0
      : 4 * Number.EPSILON * Math.max(1, Math.abs(x), Math.abs(y), Math.abs(z));
    const k: number = i * 6;
    bounds[k] = first ? x - r : Math.min(bounds[k]!, x - r);
    bounds[k + 1] = first ? y - r : Math.min(bounds[k + 1]!, y - r);
    bounds[k + 2] = first ? z - r : Math.min(bounds[k + 2]!, z - r);
    bounds[k + 3] = first ? x + r : Math.max(bounds[k + 3]!, x + r);
    bounds[k + 4] = first ? y + r : Math.max(bounds[k + 4]!, y + r);
    bounds[k + 5] = first ? z + r : Math.max(bounds[k + 5]!, z + r);
  }
}
