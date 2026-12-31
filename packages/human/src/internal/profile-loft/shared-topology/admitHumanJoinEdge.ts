import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftField } from "./IHumanLoftField";
import { crossHumanLoft } from "./crossHumanLoft";
import { projectHumanSection } from "./projectHumanSection";

/**
 * Cover a new chord by balls about outward crossings of the joined
 * skin. The signed bracket leaves at most one tolerance of uncertainty
 * along a unit fibre. Intersect the remaining ball with the chord and
 * visit only uncovered spans. This uses Euclidean distance to a witness,
 * so it needs no bound on the gradient of a rounded difference.
 */
export function admitHumanJoinEdge(
  field: IHumanLoftField,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  first: AutoMovieVector3Tuple,
  second: AutoMovieVector3Tuple,
  owner: string | undefined,
  lining: ReadonlySet<string>,
  accuracy: number,
  tolerance: number,
  participants?: ReadonlySet<string>,
  support?: {
    readonly guard: number;
    readonly correct: (
      point: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple,
      section: AutoMovieGeometryLoftAssembly.IProjection | undefined,
      base: IHumanLoftField,
    ) => IHumanLoftField;
  },
): boolean {
  const dx: number = b[0] - a[0], dy: number = b[1] - a[1], dz: number = b[2] - a[2];
  const length: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
  const reach: number = accuracy - tolerance;
  if (length === 0 || reach <= 0) return false;
  // A single certificate covers the whole chord, including each
  // transverse search, the residual guards and offset continuations.
  const span: number = Math.max(reach, support?.guard ?? 0);
  const aligned: boolean = first[0] * second[0] + first[1] * second[1] + first[2] * second[2] > 0;
  const clear = aligned && owner !== undefined && !lining.has(owner)
    ? field.clear?.([a[0] + dx / 2, a[1] + dy / 2, a[2] + dz / 2], length / 2 + span + tolerance, owner)
    : undefined;
  const base = clear ?? field;
  // A ball about one lip can cover the other when a slit is narrower
  // than the requested chord error. Trace the chord itself as well as
  // its normal fibres. A hard gap closed by the rounded union is skin.
  if (!clear && field.project) {
    const { boundaries } = projectHumanSection(field.project, a, [dx / length, dy / length, dz / length], length, tolerance);
    for (let i = 1; i < boundaries.length; ++i) {
      const leave = boundaries[i - 1]!, enter = boundaries[i]!;
      if (!leave.exit || enter.exit || enter.t <= 0 || leave.t >= length) continue;
      if (aligned && !leave.cut && !enter.cut) continue;
      // A chord approximating a concave lining can run in its own air.
      if (aligned && owner === leave.part && owner === enter.part && lining.has(owner)) continue;
      const low: number = Math.max(0, leave.t), high: number = Math.min(length, enter.t);
      if (low >= high) continue;
      const t: number = (low + high) / (2 * length);
      const gap = field([a[0] + t * dx, a[1] + t * dy, a[2] + t * dz]);
      if (gap.distance > 0 && (!aligned || lining.has(gap.part))) return false;
    }
  }
  const spans: number[] = [0, length];
  while (spans.length) {
    const high: number = spans.pop()!;
    const low: number = spans.pop()!;
    const mid: number = (low + high) / 2;
    const t: number = mid / length;
    const s: number = 1 - t;
    const x: number = s * first[0] + t * second[0];
    const y: number = s * first[1] + t * second[1];
    const z: number = s * first[2] + t * second[2];
    const norm: number = AutoMovieGeometryMath.hypot(x, y, z);
    if (norm === 0) return false;
    const axis: AutoMovieVector3Tuple = [x / norm, y / norm, z / norm];
    const point: AutoMovieVector3Tuple = [a[0] + t * dx, a[1] + t * dy, a[2] + t * dz];
    const section = base.project && projectHumanSection(base.project, point, axis, span, tolerance);
    // The chord has no designated rail. Even an inner wall with the
    // right name is inadmissible beyond the next material entry.
    const local = support ? support.correct(point, axis, section, base) : base;
    const hit = crossHumanLoft(local, point, axis, reach, tolerance, section, owner, lining, participants, false);
    if (!hit.resolved) return false;
    const u: number = hit.point[0] - point[0];
    const v: number = hit.point[1] - point[1];
    const w: number = hit.point[2] - point[2];
    const along: number = (dx * u + dy * v + dz * w) / length;
    const margin: number = reach * reach - (u * u + v * v + w * w);
    if (margin < 0) return false;
    const radius: number = Math.sqrt(margin + along * along);
    const left: number = mid + along - radius;
    const right: number = mid + along + radius;
    if (left <= low && right >= high) continue;
    if (high - low <= tolerance || mid === high || mid === low) return false;
    if (right < high) spans.push(Math.max(mid, right), high);
    if (left > low) spans.push(low, Math.min(mid, left));
  }
  return true;
}
