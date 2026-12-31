import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSkinPaint,
  IAutoMovieHumanSkinPoint,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanValue } from "../appearance-model/settleHumanValue";
import type { IHumanSkinPattern } from "./IHumanSkinPattern";

/**
 * Place ellipses on a rest tangent plane. Only the anchor uses station and
 * phase. Evaluating the projection in metres on either side of a chart seam
 * gives the same colour and slope even when the two owners run opposite ways.
 *
 * @reference [Projecting a decal in a local frame](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/geometries/DecalGeometry.js)
 * @param surface Unsplit skin and chart filter radii.
 * @param findings Where an authored projection cannot be drawn.
 * @returns One resolver sharing the chart search across all requested patterns.
 */
export function prepareHumanSkinPattern(
  surface: IHumanSkinPattern.ISurface,
  findings: IHumanAppearanceFinding[],
): (
  pattern: IAutoMovieHumanSkinPaint.IPattern,
  path: string,
  visible?: boolean,
) => IHumanSkinPattern | null {
  const { indices, positions, normals, coordinates, owners, closed, filterRadiusMm } = surface;
  const turn: number = 2 * Math.PI;
  let locate: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareLocateChartPoint> | undefined;
  return (pattern, path, visible = true): IHumanSkinPattern | null => {
    const { at, widthMm, heightMm, repeat } = pattern;
    const owner: number = owners.indexOf(at.owner);
    const fail = (field: string, reason: string): void => {
      findings.push({
        path: `${path}.${field}`,
        reason: `${reason} The pattern is omitted.`,
      });
    };
    const positive = (
      value: number,
      field: string,
      reason: string,
    ): boolean => {
      if (value > 0) return true;
      fail(field, reason);
      return false;
    };
    if (owner < 0) fail("at.owner", `No surface named ${at.owner}.`);
    const wide: boolean = positive(
      widthMm,
      "widthMm",
      "The width must be positive.",
    );
    const tall: boolean = positive(
      heightMm,
      "heightMm",
      "The height must be positive.",
    );
    if (owner < 0 || !wide || !tall) return null;
    const station: number = settleHumanValue(
      `${path}.at.station`,
      at.station,
      0,
      1,
      findings,
    );
    locate ??=
      AutoMovieGeometryMeshInspectionOperations.prepareLocateChartPoint(surface, turn);
    const point: IAutoMovieHumanSkinPoint | null = locate(
      owner,
      station,
      at.phase % turn,
    );
    if (!point || !hasArea(point.vertices, coordinates, turn)) {
      fail("at", "The material chart has no area here.");
      return null;
    }
    const centre: AutoMovieVector3Tuple = interpolate(positions, point);
    const [x, y, z] = interpolate(normals, point);
    const length: number = Math.sqrt(x * x + y * y + z * z);
    if (!positive(length, "at", "The surface has no normal here.")) return null;
    // Width is up cross normal. At a pole use +X for up.
    const horizontal: number = Math.sqrt(x * x + z * z);
    const right: AutoMovieVector3Tuple = horizontal > 0
      ? [z / horizontal, 0, -x / horizontal]
      : [0, 0, y / length];
    const up: AutoMovieVector3Tuple = [
      y * right[2] / length,
      (z * right[0] - x * right[2]) / length,
      -y * right[0] / length,
    ];
    const angle: number = (pattern.angle ?? 0) % turn;
    const cos: number = AutoMovieGeometryMath.cos(angle);
    const sin: number = AutoMovieGeometryMath.sin(angle);
    const allowed: Set<number> = new Set([owner]);
    pattern.across?.forEach((name: string, i: number): void => {
      const next: number = owners.indexOf(name);
      if (next >= 0) allowed.add(next);
      else findings.push({ path: `${path}.across[${i}]`, reason: `No surface named ${name}. This extension is omitted.` });
    });
    const facing = (i: number): number => normals[i]! * x +
      normals[i +
      1]! * y +
      normals[i +
      2]! * z;
    // A transparent pattern still reports invalid anchors, extensions and exposure.
    const triangles: Uint8Array | null = visible && (!repeat || repeat.density > 0)
      ? new Uint8Array(Math.ceil(closed.length / 8))
      : null;
    const includes = (t: number): boolean => (triangles![t >>>
      3]! &
      (1 <<
      (t &
      7))) !==
      0;
    const diameter: number = Math.min(widthMm, heightMm);
    let found: boolean = false;
    for (let t: number = 0; t < closed.length; ++t) {
      if (closed[t]) continue;
      const a: number = 3 * indices[3 * t]!;
      const b: number = 3 * indices[3 * t + 1]!;
      const c: number = 3 * indices[3 * t + 2]!;
      if (
        !allowed.has(coordinates[a]!) ||
        !allowed.has(coordinates[b]!) ||
        !allowed.has(coordinates[c]!) ||
        Math.max(facing(a), facing(b), facing(c)) <= 0
      ) continue;
      if (!repeat) {
        // Non-repeating ellipse lies inside |u|, |v| <= 0.5 + edge; reject triangles whose projected AABB misses it.
        const limit: number = 0.5 + filterRadiusMm[t]! / diameter;
        let [minU, maxU, minV, maxV]: [number, number, number, number] = [Infinity, -Infinity, Infinity, -Infinity];
        for (const i of [a, b, c]) {
          const dx: number = 1000 * (positions[i]! - centre[0]);
          const dy: number = 1000 * (positions[i + 1]! - centre[1]);
          const dz: number = 1000 * (positions[i + 2]! - centre[2]);
          const h: number = dx * right[0] + dz * right[2];
          const v: number = dx * up[0] + dy * up[1] + dz * up[2];
          const uCoord: number = (cos * h + sin * v) / widthMm;
          const vCoord: number = (cos * v - sin * h) / heightMm;
          if (uCoord < minU) minU = uCoord;
          if (uCoord > maxU) maxU = uCoord;
          if (vCoord < minV) minV = vCoord;
          if (vCoord > maxV) maxV = vCoord;
        }
        if (maxU < -limit || minU > limit || maxV < -limit || minV > limit) continue;
      }
      found = true;
      if (triangles === null) break;
      triangles[t >>> 3] = triangles[t >>> 3]! | (1 << (t & 7));
    }
    if (!found) {
      fail("at", "The pattern faces no exposed skin.");
      return null;
    }
    const seed: number = (repeat?.seed ?? 0) >>> 0;
    if (repeat && repeat.seed !== seed)
      findings.push({ path: `${path}.repeat.seed`, reason: `The unsigned 32-bit seed ${seed} is used.` });
    const density: number = repeat
      ? settleHumanValue(
          `${path}.repeat.density`,
          repeat.density,
          0,
          1,
          findings,
        )
      : 1;
    if (triangles === null) return null;
    // Only the active triangle needs projected corners during a scanline.
    // Reuse the three rows across its texels in both bakes.
    const uvs: Float64Array = new Float64Array(9);
    let triangle: number = -1;
    return {
      includes,
      sample(t, weights, relief): number {
        if (!includes(t)) return 0;
        if (t !== triangle) {
          triangle = t;
          for (let k: number = 0; k < 3; ++k) {
            const i: number = 3 * indices[3 * t + k]!;
            const dx: number = 1000 * (positions[i]! - centre[0]);
            const dy: number = 1000 * (positions[i + 1]! - centre[1]);
            const dz: number = 1000 * (positions[i + 2]! - centre[2]);
            const horizontal: number = dx * right[0] + dz * right[2];
            const vertical: number = dx * up[0] + dy * up[1] + dz * up[2];
            uvs[3 * k] = (cos * horizontal + sin * vertical) / widthMm;
            uvs[3 * k + 1] = (cos * vertical - sin * horizontal) / heightMm;
            uvs[3 * k + 2] = facing(i);
          }
        }
        const [p, q, r] = weights;
        if (p * uvs[2]! + q * uvs[5]! + r * uvs[8]! <= 0) return 0;
        let u: number = p * uvs[0]! + q * uvs[3]! + r * uvs[6]!;
        let v: number = p * uvs[1]! + q * uvs[4]! + r * uvs[7]!;
        if (repeat) {
          const row: number = Math.round(v);
          u -= (row & 1) * 0.5;
          const col: number = Math.round(u);
          if (density < 1 &&
            AutoMovieGeometryRandom.philox4x32([col >>> 0, row >>> 0, 0, 0], [seed, 0])[0] >= density * 0x100000000)
            return 0;
          u -= col;
          v -= row;
        }
        const squared: number = 4 * (u * u + v * v);
        if (relief) {
          const peak: number = Math.max(0, 1 - squared);
          return peak * peak;
        }
        const edge: number = 2 * filterRadiusMm[t]! / diameter;
        return edge > 0
          ? AutoMovieGeometryMath.clamp(0.5 + (1 - Math.sqrt(squared)) / (2 * edge), 0, 1)
          : Number(squared <= 1);
      },
    };
  };
}

function interpolate(
  values: ArrayLike<number>,
  { vertices, weights }: IAutoMovieHumanSkinPoint,
): AutoMovieVector3Tuple {
  const axis = (k: number): number => values[3 * vertices[0] +
    k]! * weights[0] +
    values[3 * vertices[1] +
      k]! * weights[1] + values[3 * vertices[2] +
      k]! * weights[2];
  return [axis(0), axis(1), axis(2)];
}

/** Mixed edges are valid chart boundaries. Test the Jacobian inside one owner only. */
function hasArea(
  vertices: readonly number[],
  coordinates: ArrayLike<number>,
  turn: number,
): boolean {
  const a: number = 3 * vertices[0]!;
  const b: number = 3 * vertices[1]!;
  const c: number = 3 * vertices[2]!;
  if (coordinates[a] !== coordinates[b] || coordinates[a] !== coordinates[c])
    return true;
  const phase = (index: number): number => {
    const delta: number = coordinates[index + 2]! - coordinates[a + 2]!;
    return delta - turn * Math.round(delta / turn);
  };
  return (coordinates[b + 1]! - coordinates[a + 1]!) * phase(c) !==
    (coordinates[c + 1]! - coordinates[a + 1]!) * phase(b);
}
