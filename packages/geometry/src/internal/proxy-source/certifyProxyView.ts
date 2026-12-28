import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";
import type { IProxySourceDescriptor } from "./IProxySourceDescriptor";
import type { IProxyViewCertification } from "./IProxyViewCertification";
import type { IProxyViewRequest } from "./IProxyViewRequest";

const OUTWARD_SCALE: number = 1 + 8 * Number.EPSILON;
const RAD2DEG: number = 180 / Math.PI;

/**
 * Certify whether a baked image proxy may replace exact geometry for one view (#8764).
 *
 * Always retains exact geometry for shadow/probe/reflection/mask/flow/collision/Exchange
 * passes, panorama/exact views, edited sources, relit scenes, missing depth bounds,
 * view-angle deviation beyond `maxAngleDegrees`, or parallax above `maxParallaxPixels`.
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
  if (!source.eligible) return reject("source_ineligible");
  if (source.digest !== view.bakedSourceDigest)
    return reject("source_invalidated");
  if (view.lightingDigest !== view.bakedLightingDigest)
    return reject("relighting_changed");
  if (view.alphaUncertain) return reject("alpha_uncertain");
  if (view.temporalDiscontinuity) return reject("temporal_discontinuity");

  const maxAngleDegrees: number =
    view.maxAngleDegrees ?? AutoMovieGeometryTolerance.POLICY.maxRotationDegrees;
  if (
    !Number.isFinite(maxAngleDegrees) ||
    maxAngleDegrees < 0 ||
    !Number.isFinite(view.maxParallaxPixels) ||
    view.maxParallaxPixels < 0 ||
    !Number.isFinite(view.focalLengthX) ||
    !Number.isFinite(view.focalLengthY)
  )
    return reject("invalid_view");

  const bLen: number = Math.hypot(
    view.bakedDirection.x,
    view.bakedDirection.y,
    view.bakedDirection.z,
  );
  const vLen: number = Math.hypot(
    view.viewDirection.x,
    view.viewDirection.y,
    view.viewDirection.z,
  );
  if (!Number.isFinite(bLen) || bLen <= 0 || !Number.isFinite(vLen) || vLen <= 0)
    return reject("invalid_view");

  const bx: number = view.bakedDirection.x / bLen;
  const by: number = view.bakedDirection.y / bLen;
  const bz: number = view.bakedDirection.z / bLen;
  const vx: number = view.viewDirection.x / vLen;
  const vy: number = view.viewDirection.y / vLen;
  const vz: number = view.viewDirection.z / vLen;
  const dot: number = bx * vx + by * vy + bz * vz;
  const crossLen: number = Math.hypot(
    by * vz - bz * vy,
    bz * vx - bx * vz,
    bx * vy - by * vx,
  );
  const angleRad: number =
    bx === vx && by === vy && bz === vz ? 0 : Math.atan2(crossLen, dot);
  const angleDegrees: number =
    angleRad === 0 ? 0 : angleRad * RAD2DEG * OUTWARD_SCALE;
  if (angleDegrees > maxAngleDegrees)
    return reject("angle_exceeded", angleDegrees, Infinity);

  const focalMax: number = Math.max(
    Math.abs(view.focalLengthX),
    Math.abs(view.focalLengthY),
  );
  const sinAngle: number = Math.min(1, crossLen * OUTWARD_SCALE);
  let parallaxPixels: number;
  if (view.projection === "perspective") {
    const z: number | undefined = view.minDepth;
    if (z === undefined || !Number.isFinite(z) || z <= 0)
      return reject("no_depth_bound", angleDegrees, Infinity);
    parallaxPixels =
      (focalMax * source.depthThickness * sinAngle) / z * OUTWARD_SCALE;
  } else {
    parallaxPixels = focalMax * source.depthThickness * sinAngle * OUTWARD_SCALE;
  }

  if (!Number.isFinite(parallaxPixels) || parallaxPixels > view.maxParallaxPixels)
    return reject("parallax_exceeded", angleDegrees, parallaxPixels);

  return {
    certified: true,
    reason: "certified",
    angleDegrees,
    parallaxPixels,
  };
}
