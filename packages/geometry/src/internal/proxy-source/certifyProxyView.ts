import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";
import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { normalizationScale } from "../vectors/vector3/normalizationScale";
import type { IProxySourceDescriptor } from "./IProxySourceDescriptor";
import type { IProxyViewCertification } from "./IProxyViewCertification";
import type { IProxyViewRequest } from "./IProxyViewRequest";

const OUTWARD_SCALE: number = 1 + 16 * Number.EPSILON;
const LOW: number = powerOfTwo(-128);
const HIGH: number = powerOfTwo(128);

interface IBasis {
  readonly rx: number; readonly ry: number; readonly rz: number;
  readonly ux: number; readonly uy: number; readonly uz: number;
  readonly dx: number; readonly dy: number; readonly dz: number;
}

/**
 * Certify whether a baked image proxy may replace exact geometry for one view (#8764).
 *
 * Enforces matching bake projection, positive focal lengths, positive bake and query
 * depths (for perspective), full 3D orientation including camera roll, and conservative
 * outward-rounded parallax combining angular shift, on-axis front/rear magnification
 * change, and camera roll. Always retains exact geometry when uncertain or invalid.
 */
export function certifyProxyView(
  source: IProxySourceDescriptor,
  view: IProxyViewRequest,
): IProxyViewCertification {
  const reject = (
    reason: IProxyViewCertification["reason"],
    angleDegrees: number = Infinity,
    parallaxPixels: number = Infinity,
  ): IProxyViewCertification => ({
    certified: false,
    reason,
    angleDegrees,
    parallaxPixels,
  });

  if (view.pass !== "beauty") return reject("unsupported_pass");
  if (view.requireExact || view.projection === "panorama")
    return reject("unsupported_view");
  if (view.projection !== view.bakedProjection)
    return reject("projection_mismatch");
  if (!source.eligible) return reject("source_ineligible");
  if (source.digest !== view.bakedSourceDigest)
    return reject("source_invalidated");
  if (view.lightingDigest !== view.bakedLightingDigest)
    return reject("relighting_changed");
  if (view.alphaUncertain) return reject("alpha_uncertain");
  if (view.temporalDiscontinuity) return reject("temporal_discontinuity");

  const maxAngleDegrees: number =
    view.maxAngleDegrees ?? AutoMovieGeometryTolerance.POLICY.maxRotationDegrees;
  // Canonical policy cap: overrides may only tighten, never relax POLICY.maxRotationDegrees (0.5 deg).
  if (
    maxAngleDegrees >= 0 &&
    maxAngleDegrees <= AutoMovieGeometryTolerance.POLICY.maxRotationDegrees &&
    view.maxParallaxPixels >= 0 &&
    view.maxParallaxPixels < Infinity &&
    view.focalLengthX > 0 &&
    view.focalLengthX < Infinity &&
    view.focalLengthY > 0 &&
    view.focalLengthY < Infinity
  ) {
    // Admissible rotation and parallax bounds.
  } else {
    return reject("invalid_view");
  }

  const bakedBasis: IBasis | null = buildBasis(view.bakedDirection, view.bakedUp);
  const viewBasis: IBasis | null = buildBasis(view.viewDirection, view.viewUp);
  if (bakedBasis === null || viewBasis === null) return reject("invalid_view");

  // Full 3D orientation angle between baked and query camera frames (captures both direction and roll).
  const totalAngleRad: number = rotationAngleBetweenBases(bakedBasis, viewBasis);
  const angleDegrees: number = totalAngleRad === 0 ? 0 : totalAngleRad * RAD2DEG;
  if (!(totalAngleRad <= maxAngleDegrees * DEG2RAD))
    return reject("angle_exceeded", angleDegrees);

  const chord: number = frameDisplacement(bakedBasis, viewBasis);
  if (chord > 0 && maxAngleDegrees === 0) return reject("angle_exceeded", angleDegrees);
  const focal: number = Math.max(view.focalLengthX, view.focalLengthY);
  const radius: number = source.bounds.sphere.radius;
  if (!(radius >= 0 && radius < Infinity)) return reject("source_ineligible");
  let parallaxPixels: number;
  if (view.projection === "perspective") {
    const zMinView: number | undefined = view.minDepth;
    const zMinBake: number | undefined = view.bakedDepth;
    if (
      zMinView !== undefined &&
      zMinBake !== undefined &&
      zMinView > 0 &&
      zMinView < Infinity &&
      zMinBake > 0 &&
      zMinBake < Infinity
    ) {
      // Admissible positive minimum depths for bake and query views.
    } else {
      return reject("no_depth_bound", angleDegrees, Infinity);
    }

    parallaxPixels = boundParallax(focal, radius, chord, view.maxParallaxPixels, zMinView, zMinBake);
  } else {
    parallaxPixels = boundParallax(focal, radius, chord, view.maxParallaxPixels);
  }

  if (parallaxPixels <= view.maxParallaxPixels) {
    return {
      certified: true,
      reason: "certified",
      angleDegrees,
      parallaxPixels,
    };
  }
  return reject("parallax_exceeded", angleDegrees, parallaxPixels);
}

function buildBasis(
  dir: IAutoMovieVector3,
  up: IAutoMovieVector3,
): IBasis | null {
  const d: number = normalizationScale(dir) || 1;
  const u: number = normalizationScale(up) || 1;
  const dLen: number = hypotBinary64(dir.x / d, dir.y / d, dir.z / d);
  const uLen: number = hypotBinary64(up.x / u, up.y / u, up.z / u);
  if (!(dLen > 0 && uLen > 0)) return null;
  const dx: number = dir.x / d / dLen;
  const dy: number = dir.y / d / dLen;
  const dz: number = dir.z / d / dLen;
  const x: number = up.x / u / uLen;
  const y: number = up.y / u / uLen;
  const z: number = up.z / u / uLen;
  // The parallelism threshold is angular, independent of either vector's scale.
  const uDotD: number = x * dx + y * dy + z * dz;
  const ox: number = x - uDotD * dx;
  const oy: number = y - uDotD * dy;
  const oz: number = z - uDotD * dz;
  const oLen: number = hypotBinary64(ox, oy, oz);
  if (oLen > 1e-12 && oLen < Infinity) {
    // Non-parallel up vector.
  } else {
    return null;
  }
  const ux: number = ox / oLen;
  const uy: number = oy / oLen;
  const uz: number = oz / oLen;
  const rx: number = uy * dz - uz * dy;
  const ry: number = uz * dx - ux * dz;
  const rz: number = ux * dy - uy * dx;
  return { rx, ry, rz, ux, uy, uz, dx, dy, dz };
}

function rotationAngleBetweenBases(a: IBasis, b: IBasis): number {
  if (
    a.rx === b.rx && a.ry === b.ry && a.rz === b.rz &&
    a.ux === b.ux && a.uy === b.uy && a.uz === b.uz &&
    a.dx === b.dx && a.dy === b.dy && a.dz === b.dz
  )
    return 0;
  // Relative rotation matrix M = A^T B (columns of A dotted with columns of B).
  const m00: number = a.rx * b.rx + a.ry * b.ry + a.rz * b.rz;
  const m01: number = a.rx * b.ux + a.ry * b.uy + a.rz * b.uz;
  const m02: number = a.rx * b.dx + a.ry * b.dy + a.rz * b.dz;
  const m10: number = a.ux * b.rx + a.uy * b.ry + a.uz * b.rz;
  const m11: number = a.ux * b.ux + a.uy * b.uy + a.uz * b.uz;
  const m12: number = a.ux * b.dx + a.uy * b.dy + a.uz * b.dz;
  const m20: number = a.dx * b.rx + a.dy * b.ry + a.dz * b.rz;
  const m21: number = a.dx * b.ux + a.dy * b.uy + a.dz * b.uz;
  const m22: number = a.dx * b.dx + a.dy * b.dy + a.dz * b.dz;
  const trace: number = m00 + m11 + m22;
  const cosTheta: number = Math.max(-1, Math.min(1, 0.5 * (trace - 1)));
  // For angles near 0, 0.5 * ||skew(M)|| = |sin(theta)| avoids acos cancellation near 1.
  const skewNorm: number = 0.5 * hypotBinary64(m21 - m12, m02 - m20, m10 - m01);
  return cosTheta >= 0 ? atan2Binary64(skewNorm, cosTheta) : acosBinary64(cosTheta);
}

/** The Frobenius norm bounds every unit displacement, including pure roll. */
function frameDisplacement(a: IBasis, b: IBasis): number {
  const right: number = hypotBinary64(a.rx - b.rx, a.ry - b.ry, a.rz - b.rz);
  const up: number = hypotBinary64(a.ux - b.ux, a.uy - b.uy, a.uz - b.uz);
  const direction: number = hypotBinary64(a.dx - b.dx, a.dy - b.dy, a.dz - b.dz);
  // Keep the full depth-thickness allowance for a change of sight line.
  const distance: number = Math.max(2 * direction, hypotBinary64(right, up, direction));
  if (distance === 0) return 0;
  // Allow for a subtraction and two stages of three-ulp lengths.
  return distance * OUTWARD_SCALE + 16 * Number.MIN_VALUE;
}

/**
 * At query depth z a rotation moves any point by at most R times the
 * frame displacement. Its projection also changes with depth by at most
 * R/z times that shift. On-axis magnification adds the original depth
 * term. Subtract minimum depths before adding R to either one.
 */
function boundParallax(
  focal: number,
  radius: number,
  chord: number,
  limit: number,
  depth?: number,
  baked?: number,
): number {
  if (radius === 0 || (chord === 0 && depth === baked)) return 0;
  const z: number = depth ?? 1;
  const b: number = baked ?? 1;
  // With these operands even adjacent depths differ by at least 2^-181.
  // Products of four factors and both quotients stay in the normal range.
  if (Math.min(focal, radius, chord || 1, z, b) >= LOW &&
      Math.max(focal, radius, chord, z, b) <= HIGH) {
    const angle: number = focal * radius * chord;
    const bound: number = depth === undefined ? angle :
      angle * (1 + radius / z) / z +
      focal * radius * radius * Math.abs(b - z) / ((z + radius) * z * b);
    const upper: number = bound * OUTWARD_SCALE;
    if (upper <= limit || upper - limit > 64 * Number.EPSILON * upper) return upper;
  }
  // Evaluate the same expression as a single fraction for extreme scales
  // and decisions within the rounding allowance of the inclusive limit.
  const grid: bigint[] = finiteBinary64Grid([1, focal, radius, chord, z, b]);
  const unit: bigint = grid[0]!, f: bigint = grid[1]!, r: bigint = grid[2]!, c: bigint = grid[3]!;
  if (depth === undefined)
    return roundMotionKeyFraction({ numerator: f * r * c, denominator: unit ** 3n }, 1);
  const v: bigint = grid[4]!, w: bigint = grid[5]!;
  const delta: bigint = v < w ? w - v : v - w;
  const center: bigint = v + r;
  return roundMotionKeyFraction({
    numerator: f * r * (c * center * center * w + unit * r * delta * v),
    denominator: unit * unit * v * v * center * w,
  }, 1);
}
