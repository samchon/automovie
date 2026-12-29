import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";
import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import type { IProxySourceDescriptor } from "./IProxySourceDescriptor";
import type { IProxyViewCertification } from "./IProxyViewCertification";
import type { IProxyViewRequest } from "./IProxyViewRequest";

const OUTWARD_SCALE: number = 1 + 8 * Number.EPSILON;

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
  const dirDot: number =
    bakedBasis.dx * viewBasis.dx +
    bakedBasis.dy * viewBasis.dy +
    bakedBasis.dz * viewBasis.dz;
  const dirCross: number = hypotBinary64(
    bakedBasis.dy * viewBasis.dz - bakedBasis.dz * viewBasis.dy,
    bakedBasis.dz * viewBasis.dx - bakedBasis.dx * viewBasis.dz,
    bakedBasis.dx * viewBasis.dy - bakedBasis.dy * viewBasis.dx,
  );
  const totalAngleRad: number = rotationAngleBetweenBases(bakedBasis, viewBasis);
  const angleDegrees: number = totalAngleRad === 0 ? 0 : totalAngleRad * RAD2DEG;
  // Inclusive canonical rotation check separated from conservative outward-rounded pixel bound.
  if (totalAngleRad <= maxAngleDegrees * DEG2RAD) {
    // Within rotation limit.
  } else {
    return reject("angle_exceeded", angleDegrees, Infinity);
  }

  // Separate pure roll sin component by comparing up vectors after minimal alignment of view directions.
  const rollSin: number = rollSineBetweenBases(bakedBasis, viewBasis, dirDot, dirCross);
  const focalMax: number = Math.max(view.focalLengthX, view.focalLengthY);
  const sinDir: number = Math.min(1, dirCross * OUTWARD_SCALE);
  const radius: number = source.bounds.sphere.radius;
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

    const zViewCenter: number = zMinView + radius;
    const zBakeCenter: number = zMinBake + radius;
    const angularParallax: number =
      (focalMax * source.depthThickness * sinDir) / zMinView;
    // Exact front/rear perspective magnification shift under on-axis depth change z_bake -> z_view:
    // |f| * R^2 * |z_bake - z_view| / (z_view * z_min_view * z_min_bake).
    const depthParallax: number =
      (focalMax * radius * radius * Math.abs(zBakeCenter - zViewCenter)) /
      (zViewCenter * zMinView * zMinBake);
    const rollParallax: number = (focalMax * radius * rollSin) / zMinView;
    parallaxPixels = (angularParallax + depthParallax + rollParallax) * OUTWARD_SCALE;
  } else {
    const angularParallax: number = focalMax * source.depthThickness * sinDir;
    const rollParallax: number = focalMax * radius * rollSin;
    parallaxPixels = (angularParallax + rollParallax) * OUTWARD_SCALE;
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
  const dLen: number = hypotBinary64(dir.x, dir.y, dir.z);
  const uLen: number = hypotBinary64(up.x, up.y, up.z);
  // Vector norm can overflow to Infinity on huge coordinates.
  if (dLen > 0 && dLen < Infinity && uLen > 0 && uLen < Infinity) {
    // Non-degenerate direction and up vectors.
  } else {
    return null;
  }
  const dx: number = dir.x / dLen;
  const dy: number = dir.y / dLen;
  const dz: number = dir.z / dLen;
  // Orthogonalize up against dir to reject parallel/zero up vectors.
  const uDotD: number = up.x * dx + up.y * dy + up.z * dz;
  const ox: number = up.x - uDotD * dx;
  const oy: number = up.y - uDotD * dy;
  const oz: number = up.z - uDotD * dz;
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

function rollSineBetweenBases(
  a: IBasis,
  b: IBasis,
  dirDot: number,
  dirCross: number,
): number {
  if (
    a.dx === b.dx && a.dy === b.dy && a.dz === b.dz &&
    a.ux === b.ux && a.uy === b.uy && a.uz === b.uz
  )
    return 0;
  if (dirDot <= -1 + 1e-12) return 1;
  // Parallel-transport a.up from a.dir to b.dir via minimal rotation:
  // u' = u - ((u . b.dir) / (1 + a.dir . b.dir)) * (a.dir + b.dir).
  const factor: number =
    (a.ux * b.dx + a.uy * b.dy + a.uz * b.dz) / (1 + dirDot);
  const tx: number = a.ux - factor * (a.dx + b.dx);
  const ty: number = a.uy - factor * (a.dy + b.dy);
  const tz: number = a.uz - factor * (a.dz + b.dz);
  const tLen: number = hypotBinary64(tx, ty, tz);
  if (tLen <= 1e-12) return Math.min(1, dirCross);
  const ntx: number = tx / tLen;
  const nty: number = ty / tLen;
  const ntz: number = tz / tLen;
  const rollCross: number = hypotBinary64(
    nty * b.uz - ntz * b.uy,
    ntz * b.ux - ntx * b.uz,
    ntx * b.uy - nty * b.ux,
  );
  const rollDot: number = ntx * b.ux + nty * b.uy + ntz * b.uz;
  return rollDot < 0 ? 1 : Math.min(1, rollCross * OUTWARD_SCALE);
}
