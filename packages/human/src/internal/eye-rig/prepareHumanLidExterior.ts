import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHarmonicField } from "../skin-rig/IHumanHarmonicField";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";

/**
 * Extend lid and outer-face motions across the orbital skin patch.
 *
 * Uses the cotangent Dirichlet solve of PMP 1c0820b1 in globe coordinates
 * (latitude, elevation, radial clearance) combined with a precomputed scalar
 * harmonic coordinate `s = H(1, 0)` (Joshi et al. 2007, SIGGRAPH 2007) and
 * C¹ Hermite weights:
 *   - inner lid-shelf field: `H(u_inner, 0) * s * (3 - 2s)`
 *   - outer orbital-rim field: `H(0, u_outer) * (1 - s) * (1 + 2s)`
 *
 * For constant boundary fields this yields `3s² - 2s³` and `1 - 3s² + 2s³`,
 * preserving exact partition of unity, the maximum principle (zero globe
 * overshoot), linear superposition between direct cheek/lid channels and
 * driven lid keys, and C¹ zero normal-derivative across the zig-zag spherical
 * outer orbital boundary.
 *
 * @param side Eye at rest.
 * @param positions Whole skin in metres.
 * @param points Shelf and lining in eye coordinates.
 * @param face Free vertices with rest latitude, elevation and gap.
 * @param coincident Canonical vertex of each weld.
 * @param field Cotangent system for the free facial patch.
 * @returns Coupled projection and outer-channel harmonic extension.
 */
export function prepareHumanLidExterior(
  side: IHumanLidRig.ISide,
  positions: ArrayLike<number>,
  points: ReadonlyMap<number, IHumanLidPoint>,
  face: ReadonlyMap<number, AutoMovieVector3Tuple>,
  coincident: Int32Array,
  field: IHumanHarmonicField,
): {
  project(
    samples: ReadonlyMap<number, IHumanLidSample>,
    radius: IHumanLidRig.ISide["radius"],
    carried: ReadonlyMap<number, IHumanLidShift>,
  ): void;
  extend(
    carried: ReadonlyMap<number, AutoMovieVector3Tuple>,
  ): Map<number, AutoMovieVector3Tuple>;
} {
  const boundary: Map<number, AutoMovieVector3Tuple> = new Map();
  const innerBoundary: Set<number> = new Set();
  const rest: Map<number, AutoMovieVector3Tuple> = new Map();
  field.boundary((_: number, v: number): void => {
    if (boundary.has(v)) return;
    const anchor: IHumanLidPoint | undefined = points.get(v);
    if (anchor !== undefined) {
      innerBoundary.add(v);
      boundary.set(v, [anchor.latitude, anchor.elevation, anchor.gap]);
      return;
    }
    const p: AutoMovieVector3Tuple = [
      positions[3 * v]! - side.centre[0],
      positions[3 * v + 1]! - side.centre[1],
      positions[3 * v + 2]! - side.centre[2],
    ];
    rest.set(v, p);
    boundary.set(v, [
      Math.atan2(p[2], Math.hypot(p[0], p[1])),
      Math.atan2(p[1], p[0]),
      Math.hypot(...p) - side.radius(...p),
    ]);
  });
  // Precompute scalar harmonic coordinate s = H(1 on inner shelf, 0 on outer rim).
  const coordRhs: Float64Array = new Float64Array(field.nodes.length);
  field.boundary((i: number, v: number, w: number): void => {
    if (innerBoundary.has(v)) coordRhs[i]! += w;
  });
  const harmonicCoord: Float64Array = field.solve(coordRhs);

  function angularDelta(
    x: number,
    y: number,
    z: number,
    latitude: number,
    elevation: number,
    gap: number,
    radius: IHumanLidRig.ISide["radius"],
  ): AutoMovieVector3Tuple {
    // ROS angles a96224f9, shortest_angular_distance. Two atan2 readings
    // differ by at most one revolution, even across the rear axis.
    let turn: number = Math.atan2(y, x) - elevation;
    if (turn > Math.PI) turn -= 2 * Math.PI;
    else if (turn <= -Math.PI) turn += 2 * Math.PI;
    return [
      Math.atan2(z, Math.hypot(x, y)) - latitude,
      turn,
      Math.hypot(x, y, z) - radius(x, y, z) - gap,
    ];
  }

  function solveGroup(
    delta: ReadonlyMap<number, AutoMovieVector3Tuple>,
    isInner: boolean,
  ): [Float64Array, Float64Array, Float64Array] {
    const latSum: Float64Array = new Float64Array(field.nodes.length);
    const elevSum: Float64Array = new Float64Array(field.nodes.length);
    const gapSum: Float64Array = new Float64Array(field.nodes.length);
    field.boundary((i: number, v: number, w: number): void => {
      if (innerBoundary.has(v) !== isInner) return;
      const change: AutoMovieVector3Tuple | undefined = delta.get(v);
      if (change === undefined) return;
      latSum[i]! += w * change[0];
      elevSum[i]! += w * change[1];
      gapSum[i]! += w * change[2];
    });
    return [field.solve(latSum), field.solve(elevSum), field.solve(gapSum)];
  }

  function project(
    samples: ReadonlyMap<number, IHumanLidSample>,
    radius: IHumanLidRig.ISide["radius"],
    carried: ReadonlyMap<number, IHumanLidShift>,
  ): void {
    const innerDelta: Map<number, AutoMovieVector3Tuple> = new Map();
    const outerDelta: Map<number, AutoMovieVector3Tuple> = new Map();
    for (const [v, [latitude, elevation, gap]] of boundary) {
      if (innerBoundary.has(v)) {
        const start: AutoMovieVector3Tuple = samples.get(v)!.point;
        const shift: AutoMovieVector3Tuple | undefined = carried.get(
          v,
        )?.position;
        innerDelta.set(
          v,
          angularDelta(
            start[0] + (shift?.[0] ?? 0),
            start[1] + (shift?.[1] ?? 0),
            start[2] + (shift?.[2] ?? 0),
            latitude,
            elevation,
            gap,
            radius,
          ),
        );
      } else {
        const sample: IHumanLidSample | undefined = samples.get(v);
        const shift: AutoMovieVector3Tuple | undefined = carried.get(
          v,
        )?.position;
        if (sample === undefined && shift === undefined) continue;
        const start: AutoMovieVector3Tuple = sample !== undefined
          ? sample.point
          : rest.get(v)!;
        outerDelta.set(
          v,
          angularDelta(
            start[0] + (shift?.[0] ?? 0),
            start[1] + (shift?.[1] ?? 0),
            start[2] + (shift?.[2] ?? 0),
            latitude,
            elevation,
            gap,
            radius,
          ),
        );
      }
    }
    const [inLat, inElev, inGap] = solveGroup(innerDelta, true);
    const [outLat, outElev, outGap] =
      outerDelta.size > 0 ? solveGroup(outerDelta, false) : [null, null, null];
    for (const [v, [latitude, elevation, gap]] of face) {
      const i: number = field.unknown[coincident[v]!]!;
      const s: number = Math.max(0, Math.min(1, harmonicCoord[i]!));
      const inW: number = s * (3 - 2 * s);
      const outW: number = (1 - s) * (1 + 2 * s);
      const a: number = latitude + inLat[i]! * inW + (outLat ? outLat[i]! * outW : 0);
      const b: number = elevation + inElev[i]! * inW + (outElev ? outElev[i]! * outW : 0);
      const c: number = inGap[i]! * inW + (outGap ? outGap[i]! * outW : 0);
      const cos: number = Math.cos(a);
      const p: AutoMovieVector3Tuple = samples.get(v)!.point;
      p[0] = cos * Math.cos(b);
      p[1] = cos * Math.sin(b);
      p[2] = Math.sin(a);
      const distance: number = radius(...p) + gap + c;
      for (let axis: number = 0; axis < 3; ++axis) p[axis]! *= distance;
    }
  }

  function extend(
    carried: ReadonlyMap<number, AutoMovieVector3Tuple>,
  ): Map<number, AutoMovieVector3Tuple> {
    const outerDelta: Map<number, AutoMovieVector3Tuple> = new Map();
    for (const [v, [latitude, elevation, gap]] of boundary) {
      if (innerBoundary.has(v)) continue;
      const shift: AutoMovieVector3Tuple | undefined = carried.get(v);
      if (shift === undefined) continue;
      const start: AutoMovieVector3Tuple = rest.get(v)!;
      outerDelta.set(
        v,
        angularDelta(
          start[0] + shift[0],
          start[1] + shift[1],
          start[2] + shift[2],
          latitude,
          elevation,
          gap,
          side.radius,
        ),
      );
    }
    const result: Map<number, AutoMovieVector3Tuple> = new Map();
    if (outerDelta.size === 0) return result;
    const [outLat, outElev, outGap] = solveGroup(outerDelta, false);
    const [cx, cy, cz] = side.centre;
    for (const [v, [latitude, elevation, gap]] of face) {
      const i: number = field.unknown[coincident[v]!]!;
      const s: number = Math.max(0, Math.min(1, harmonicCoord[i]!));
      const outW: number = (1 - s) * (1 + 2 * s);
      const a: number = latitude + outLat[i]! * outW;
      const b: number = elevation + outElev[i]! * outW;
      const cos: number = Math.cos(a);
      const dx: number = cos * Math.cos(b);
      const dy: number = cos * Math.sin(b);
      const dz: number = Math.sin(a);
      const distance: number = side.radius(dx, dy, dz) + gap + outGap[i]! * outW;
      result.set(v, [
        cx + dx * distance - positions[3 * v]!,
        cy + dy * distance - positions[3 * v + 1]!,
        cz + dz * distance - positions[3 * v + 2]!,
      ]);
    }
    return result;
  }

  return { project, extend };
}
