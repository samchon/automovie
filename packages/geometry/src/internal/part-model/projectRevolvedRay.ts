import type {
  IAutoMovieModelShapeTube,
  IAutoMoviePartLeaf,
  IAutoMoviePlanarRegion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { meridianPoints } from "../model-form/meridianPoints";
import { roundTube } from "../model-form/roundTube";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { planarRingCrossingFailure } from "../planar-region/planarRingCrossingFailure";
import { quadraticRoots } from "../polynomial-roots/quadraticRoots";
import { squareOf } from "../scalar-arithmetic/squareOf";
import { sumRemainder } from "../scalar-arithmetic/sumRemainder";
import { add, dot, normalize, scale } from "../vectors/vector3";

/**
 * Cast a ray against an unsegmented smooth surface of revolution about local `+Y`.
 *
 * Returns `undefined` when the shape is not a smooth revolved profile (including
 * explicit-segment polygonal rings and tubes) so the caller falls back to faceted solids.
 * Returns `null` when the ray misses the revolved solid in the forward direction.
 * Throws `RangeError` when an `"enter"` ray starts strictly inside the solid.
 */
export function projectRevolvedRay(
  shape: IAutoMoviePartLeaf.Shape,
  origin: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  exit: boolean,
): {
  readonly point: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3;
} | null | undefined {
  const revolved = extractRevolvedProfiles(shape);
  if (revolved === undefined) return undefined;
  const { profiles, arc } = revolved;
  const hasArc: boolean = arc !== undefined && arc.to - arc.from < 360;
  const arcFrom: number = arc?.from ?? 0;
  const arcSpan: number = arc !== undefined ? arc.to - arc.from : 360;
  let reach: number = 0;
  for (const poly of profiles) {
    for (const p of poly) {
      reach = Math.max(reach, Math.abs(p.x), Math.abs(p.y));
    }
  }
  const boundaryTol: number = weldDistance(Math.max(1, reach));
  const angTol: number = 1e-9;

  if (!exit) {
    const r0: number = hypotBinary64(origin.x, origin.z);
    if (inArc(origin.x, origin.z, true)) {
      for (const poly of profiles) {
        if (
          pointInProfile(poly, r0, origin.y) &&
          !pointOnProfileBoundary(poly, r0, origin.y, boundaryTol, hasArc)
        ) {
          throw new RangeError("An enter projection cannot start inside the leaf solid.");
        }
      }
    }
  }

  // Shift origin near the solid so distant rays avoid quadratic cancellation.
  const shift: number = Math.max(0, -dot(origin, direction));
  const o: IAutoMovieVector3 = shift > 0 ? add(origin, scale(direction, shift)) : origin;

  let bestT: number = exit ? -Infinity : Infinity;
  let bestTail: number = 0;
  let bestSlope: number = 0;
  let bestPoint: IAutoMovieVector3 | undefined;
  let bestNormal: IAutoMovieVector3 | undefined;

  for (const poly of profiles) {
    const doubledArea: number = measureDoubledPlanarArea(poly);
    if (doubledArea === 0) continue;
    const sign: number = doubledArea > 0 ? 1 : -1;
    const n: number = poly.length;

    for (let i: number = 0; i < n; ++i) {
      const a: IAutoMovieVector2 = poly[i]!;
      const b: IAutoMovieVector2 = poly[(i + 1) % n]!;
      const dr: number = b.x - a.x;
      const dy: number = b.y - a.y;
      const edgeLen: number = hypotBinary64(dr, dy);
      if (edgeLen === 0) continue;
      if (a.x <= 0 && b.x <= 0) continue;

      if (dy === 0) {
        if (direction.y === 0) continue;
        const localT: number = (a.y - o.y) / direction.y;
        if (overflowsBinary64(localT)) continue;
        const p: IAutoMovieVector3 = add(o, scale(direction, localT));
        const r: number = hypotBinary64(p.x, p.z);
        const rMin: number = Math.min(a.x, b.x);
        const rMax: number = Math.max(a.x, b.x);
        if (r < rMin - boundaryTol || r > rMax + boundaryTol) continue;
        if (!inArc(p.x, p.z, false)) continue;
        const ny: number = sign * dr < 0 ? 1 : -1;
        consider(localT, { x: p.x, y: a.y, z: p.z }, { x: 0, y: ny, z: 0 });
        continue;
      }

      const nr: number = (sign * dy) / edgeLen;
      const ny: number = (-sign * dr) / edgeLen;
      const m: number = dr / dy;
      const c0: number = a.x + m * (o.y - a.y);
      const c1: number = m * direction.y;
      const qa: number =
        direction.x * direction.x + direction.z * direction.z - c1 * c1;
      const qb: number = 2 * (o.x * direction.x + o.z * direction.z - c0 * c1);
      const qc: number = squareOf(o.x) + squareOf(o.z) - squareOf(c0);

      for (const localT of quadraticRoots(qa, qb, qc)) {
        if (overflowsBinary64(localT)) continue;
        const p: IAutoMovieVector3 = add(o, scale(direction, localT));
        const u: number = (p.y - a.y) / dy;
        if (u < -1e-12 || u > 1 + 1e-12) continue;
        const r: number = hypotBinary64(p.x, p.z);
        if (r <= 0) continue;
        if (!inArc(p.x, p.z, false)) continue;
        const normal: IAutoMovieVector3 = normalize({
          x: nr * (p.x / r),
          y: ny,
          z: nr * (p.z / r),
        });
        if (dot(normal, normal) === 0) continue;
        consider(localT, p, normal);
      }
    }

    if (hasArc) {
      const caps: readonly (readonly [number, number])[] = [
        [arcFrom, -1],
        [arc!.to, 1],
      ];
      for (const [angleDeg, sideSign] of caps) {
        const rad: number = angleDeg * (Math.PI / 180);
        const ca: number = cosBinary64(rad);
        const sa: number = sinBinary64(rad);
        const planeNormal: IAutoMovieVector3 = {
          x: -sideSign * sa,
          y: 0,
          z: sideSign * ca,
        };
        const denom: number = dot(planeNormal, direction);
        if (denom === 0) continue;
        const localT: number = -dot(planeNormal, o) / denom;
        if (overflowsBinary64(localT)) continue;
        const p: IAutoMovieVector3 = add(o, scale(direction, localT));
        const r: number = p.x * ca + p.z * sa;
        if (r < -boundaryTol) continue;
        const rClamped: number = Math.max(0, r);
        if (
          pointInProfile(poly, rClamped, p.y) ||
          pointOnProfileBoundary(poly, rClamped, p.y, boundaryTol, true)
        ) {
          consider(localT, p, planeNormal);
        }
      }
    }
  }

  if (bestPoint === undefined || bestNormal === undefined || overflowsBinary64(bestT))
    return null;
  return { point: bestPoint, normal: bestNormal };

  function inArc(px: number, pz: number, strict: boolean): boolean {
    if (!hasArc) return true;
    if (px === 0 && pz === 0) return !strict;
    const deg: number = atan2Binary64(pz, px) * (180 / Math.PI);
    const delta: number = (((deg - arcFrom) % 360) + 360) % 360;
    return strict
      ? delta > angTol && delta < arcSpan - angTol
      : delta <= arcSpan + angTol || delta >= 360 - angTol;
  }

  function consider(
    localT: number,
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): void {
    const t: number = shift + localT;
    if (t < 0 || overflowsBinary64(t)) return;
    const slope: number = dot(normal, direction);
    if (exit ? slope <= 0 : slope >= 0) return;
    const low: number = sumRemainder(shift, localT, t);
    const diff: number = t === bestT ? low - bestTail : t - bestT;
    const better: boolean = exit ? diff > 0 : diff < 0;
    if (better || (diff === 0 && (exit ? slope > bestSlope : slope < bestSlope))) {
      bestT = t;
      bestTail = low;
      bestSlope = slope;
      bestPoint = point;
      bestNormal = normal;
    }
  }
}

function extractRevolvedProfiles(
  shape: IAutoMoviePartLeaf.Shape,
): {
  readonly profiles: readonly (readonly IAutoMovieVector2[])[];
  readonly arc: IAutoMovieModelShapeTube.IArc | undefined;
} | undefined {
  if (shape.type === "ring") {
    if (shape.segments !== undefined) return undefined;
    if (shape.arc !== undefined) {
      const around: number = shape.arc.to - shape.arc.from;
      if (around <= 0 || around > 360) return undefined;
    }
    const raw: readonly IAutoMovieVector2[] = shape.profile.every(
      (item): item is IAutoMovieVector2 => "x" in item,
    )
      ? shape.profile
      : meridianPoints(shape.profile, "implicit");
    const crossesAxis: boolean = raw.some((p: IAutoMovieVector2): boolean => p.x < 0);
    let candidates: readonly (readonly IAutoMovieVector2[])[] = [raw];
    if (crossesAxis) {
      let maxX: number = 1;
      let minY: number = Infinity;
      let maxY: number = -Infinity;
      for (const { x, y } of raw) {
        maxX = Math.max(maxX, x + 1);
        minY = Math.min(minY, y - 1);
        maxY = Math.max(maxY, y + 1);
      }
      const halfPlane: IAutoMoviePlanarRegion = {
        outer: [
          { x: 0, y: minY },
          { x: maxX, y: minY },
          { x: maxX, y: maxY },
          { x: 0, y: maxY },
        ],
      };
      const clipped = combinePlanarRegions([{ outer: raw }], [halfPlane], "intersection");
      if (!clipped.value?.length) return undefined;
      candidates = clipped.value.map(({ outer }) => outer);
    }
    const cleaned: (readonly IAutoMovieVector2[])[] = [];
    for (const candidate of candidates) {
      const ring: IAutoMovieVector2[] = compactRing(candidate);
      if (ring.length < 3) continue;
      if (planarRingCrossingFailure(ring, "ring") !== null) return undefined;
      if (measureDoubledPlanarArea(ring) !== 0) cleaned.push(ring);
    }
    if (!cleaned.length) return undefined;
    return { profiles: cleaned, arc: shape.arc };
  }

  if (shape.type === "tube") {
    if (shape.segments !== undefined || shape.stations.length < 2) return undefined;
    if (shape.arc !== undefined) {
      const around: number = shape.arc.to - shape.arc.from;
      if (around <= 0 || around > 360) return undefined;
    }
    const sanitized: IAutoMovieModelShapeTube.IStation[] = shape.stations.map(
      (station): IAutoMovieModelShapeTube.IStation => {
        const rawInner: number = station.inner ?? 0;
        if (rawInner < 0 || station.outer < rawInner) {
          const outer: number = Math.max(0, station.outer);
          const inner: number = Math.min(outer, Math.max(0, rawInner));
          return {
            ...station,
            outer,
            ...(station.inner === undefined ? {} : { inner }),
          };
        }
        return station;
      },
    );
    const ordered: IAutoMovieModelShapeTube.IStation[] = [...sanitized].sort(
      (a, b) => a.y - b.y,
    );
    const stations = roundTube(ordered);
    const profiles: (readonly IAutoMovieVector2[])[] = [];
    let runStart: number = -1;
    const flush = (end: number): void => {
      if (runStart < 0 || end <= runStart) {
        runStart = -1;
        return;
      }
      const rawPoly: IAutoMovieVector2[] = [];
      for (let k: number = runStart; k <= end; ++k) {
        rawPoly.push({ x: stations[k]!.outer, y: stations[k]!.y });
      }
      for (let k: number = end; k >= runStart; --k) {
        rawPoly.push({ x: stations[k]!.inner ?? 0, y: stations[k]!.y });
      }
      const poly: IAutoMovieVector2[] = compactRing(rawPoly);
      if (poly.length >= 3 && measureDoubledPlanarArea(poly) !== 0) profiles.push(poly);
      runStart = -1;
    };
    for (let i: number = 1; i < stations.length; ++i) {
      const a = stations[i - 1]!;
      const b = stations[i]!;
      const hasSpan: boolean =
        a.y < b.y && (a.outer > (a.inner ?? 0) || b.outer > (b.inner ?? 0));
      if (hasSpan) {
        if (runStart < 0) runStart = i - 1;
      } else {
        flush(i - 1);
      }
    }
    flush(stations.length - 1);
    if (!profiles.length) return undefined;
    return { profiles, arc: shape.arc };
  }

  if (shape.type === "cylinder") {
    const halfH: number = shape.height / 2;
    if (shape.radius <= 0 || halfH <= 0) return undefined;
    return {
      profiles: [
        [
          { x: 0, y: -halfH },
          { x: shape.radius, y: -halfH },
          { x: shape.radius, y: halfH },
          { x: 0, y: halfH },
        ],
      ],
      arc: undefined,
    };
  }

  if (shape.type === "cone") {
    const halfH: number = shape.height / 2;
    if (shape.radius <= 0 || halfH <= 0) return undefined;
    return {
      profiles: [
        [
          { x: 0, y: -halfH },
          { x: shape.radius, y: halfH },
          { x: 0, y: halfH },
        ],
      ],
      arc: undefined,
    };
  }

  return undefined;
}

function compactRing(points: readonly IAutoMovieVector2[]): IAutoMovieVector2[] {
  const out: IAutoMovieVector2[] = [];
  for (const p of points) {
    const prev: IAutoMovieVector2 | undefined = out[out.length - 1];
    if (prev !== undefined && prev.x === p.x && prev.y === p.y) continue;
    out.push(p);
  }
  while (out.length > 1) {
    const first: IAutoMovieVector2 = out[0]!;
    const last: IAutoMovieVector2 = out[out.length - 1]!;
    if (first.x !== last.x || first.y !== last.y) break;
    out.pop();
  }
  return out;
}

function pointInProfile(
  poly: readonly IAutoMovieVector2[],
  r: number,
  y: number,
): boolean {
  let inside: boolean = false;
  const n: number = poly.length;
  for (let i: number = 0; i < n; ++i) {
    const a: IAutoMovieVector2 = poly[i]!;
    const b: IAutoMovieVector2 = poly[(i + 1) % n]!;
    if ((a.y <= y && y < b.y) || (b.y <= y && y < a.y)) {
      const crossX: number = a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y);
      if (crossX > r) inside = !inside;
    }
  }
  return inside;
}

function pointOnProfileBoundary(
  poly: readonly IAutoMovieVector2[],
  r: number,
  y: number,
  tol: number,
  includeAxis: boolean,
): boolean {
  const n: number = poly.length;
  for (let i: number = 0; i < n; ++i) {
    const a: IAutoMovieVector2 = poly[i]!;
    const b: IAutoMovieVector2 = poly[(i + 1) % n]!;
    if (!includeAxis && a.x <= 0 && b.x <= 0) continue;
    const dx: number = b.x - a.x;
    const dy: number = b.y - a.y;
    const lenSq: number = dx * dx + dy * dy;
    let t: number = 0;
    if (lenSq > 0) {
      t = Math.max(0, Math.min(1, ((r - a.x) * dx + (y - a.y) * dy) / lenSq));
    }
    const px: number = a.x + t * dx;
    const py: number = a.y + t * dy;
    if (hypotBinary64(r - px, y - py) <= tol) return true;
  }
  return false;
}
