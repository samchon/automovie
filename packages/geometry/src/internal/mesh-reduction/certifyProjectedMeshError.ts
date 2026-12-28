import type { IProjectedMeshErrorCertificate } from "./IProjectedMeshErrorCertificate";
import type { IProjectedMeshErrorView } from "./IProjectedMeshErrorView";
import type { IReducedMeshCertificate } from "./IReducedMeshCertificate";

const OUTWARD_SCALE: number = 1 + 8 * Number.EPSILON;

/**
 * Certify projected pixel error separately from camera-independent geometric error.
 *
 * For perspective `x = fX / Z`, a component displacement bounded by `e` over depth
 * `>= z > 0` and `|X| <= b` yields pixel error `<= |f| * e * (1/z + b/z^2)`.
 * Outward rounding is applied on both axes along with deformation and lens margins.
 */
export function certifyProjectedMeshError(
  certificate: IReducedMeshCertificate,
  view: IProjectedMeshErrorView,
): IProjectedMeshErrorCertificate {
  const reject = (
    reason: IProjectedMeshErrorCertificate["reason"],
    pixelError: number = Infinity,
    pixelErrorX: number = Infinity,
    pixelErrorY: number = Infinity,
  ): IProjectedMeshErrorCertificate => ({
    certified: false,
    reason,
    pixelError,
    pixelErrorX,
    pixelErrorY,
  });

  if (view.requireExact) return reject("exact_required");
  if (!certificate.certified) return reject("geometry_uncertified");
  if (view.silhouetteOwnershipChanged) return reject("silhouette_change");
  if (
    !Number.isFinite(view.maxPixelError) ||
    view.maxPixelError < 0 ||
    !Number.isFinite(view.focalLengthX) ||
    !Number.isFinite(view.focalLengthY)
  )
    return reject("invalid_view");

  const deformation: number = view.deformationMargin ?? 0;
  const lens: number = view.lensErrorPixels ?? 0;
  if (
    !Number.isFinite(deformation) ||
    deformation < 0 ||
    !Number.isFinite(lens) ||
    lens < 0
  )
    return reject("invalid_view");

  if (view.maxNormalAngleDegrees !== undefined) {
    if (
      !Number.isFinite(view.maxNormalAngleDegrees) ||
      view.maxNormalAngleDegrees < 0
    )
      return reject("invalid_view");
    if (certificate.maxNormalAngleDegrees > view.maxNormalAngleDegrees)
      return reject("shading_limit");
  }

  const totalGeoError: number =
    (certificate.twoSidedError + deformation) * OUTWARD_SCALE;
  let pixelErrorX: number;
  let pixelErrorY: number;

  if (view.projection === "perspective") {
    const z: number | undefined = view.minDepth;
    if (z === undefined || !Number.isFinite(z) || z <= 0)
      return reject("no_depth_bound");
    const bx: number = view.maxExtentX ?? Infinity;
    const by: number = view.maxExtentY ?? Infinity;
    if (!Number.isFinite(bx) || bx < 0 || !Number.isFinite(by) || by < 0)
      return reject("invalid_view");
    const invZ: number = 1 / z;
    const invZ2: number = invZ * invZ;
    pixelErrorX = Math.abs(view.focalLengthX) * totalGeoError * (invZ + bx * invZ2) * OUTWARD_SCALE;
    pixelErrorY = Math.abs(view.focalLengthY) * totalGeoError * (invZ + by * invZ2) * OUTWARD_SCALE;
  } else {
    pixelErrorX = Math.abs(view.focalLengthX) * totalGeoError * OUTWARD_SCALE;
    pixelErrorY = Math.abs(view.focalLengthY) * totalGeoError * OUTWARD_SCALE;
  }

  const pixelError: number = (Math.hypot(pixelErrorX, pixelErrorY) + lens) * OUTWARD_SCALE;
  if (!Number.isFinite(pixelError) || pixelError > view.maxPixelError) {
    return reject("pixel_error_exceeded", pixelError, pixelErrorX, pixelErrorY);
  }
  return {
    certified: true,
    reason: "certified",
    pixelError,
    pixelErrorX,
    pixelErrorY,
  };
}
