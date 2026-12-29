import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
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
    view.maxPixelError >= 0 &&
    view.maxPixelError < Infinity &&
    Math.abs(view.focalLengthX) < Infinity &&
    Math.abs(view.focalLengthY) < Infinity
  ) {
    // Admissible pixel budget and camera focal lengths.
  } else {
    return reject("invalid_view");
  }

  const deformation: number = view.deformationMargin ?? 0;
  const lens: number = view.lensErrorPixels ?? 0;
  if (
    deformation >= 0 &&
    deformation < Infinity &&
    lens >= 0 &&
    lens < Infinity
  ) {
    // Admissible deformation and lens margins.
  } else {
    return reject("invalid_view");
  }

  if (view.maxNormalAngleDegrees !== undefined) {
    if (
      view.maxNormalAngleDegrees >= 0 &&
      view.maxNormalAngleDegrees < Infinity
    ) {
      // Admissible normal angle limit.
    } else {
      return reject("invalid_view");
    }
    if (certificate.maxNormalAngleDegrees > view.maxNormalAngleDegrees)
      return reject("shading_limit");
  }

  const totalGeoError: number =
    (certificate.twoSidedError + deformation) * OUTWARD_SCALE;
  let pixelErrorX: number;
  let pixelErrorY: number;

  if (view.projection === "perspective") {
    const z: number | undefined = view.minDepth;
    if (z !== undefined && z > 0 && z < Infinity) {
      // Admissible positive minimum depth bound.
    } else {
      return reject("no_depth_bound");
    }
    const bx: number = view.maxExtentX ?? Infinity;
    const by: number = view.maxExtentY ?? Infinity;
    if (bx >= 0 && bx < Infinity && by >= 0 && by < Infinity) {
      // Admissible lateral view extent bounds.
    } else {
      return reject("invalid_view");
    }
    const invZ: number = 1 / z;
    const invZ2: number = invZ * invZ;
    pixelErrorX = Math.abs(view.focalLengthX) * totalGeoError * (invZ + bx * invZ2) * OUTWARD_SCALE;
    pixelErrorY = Math.abs(view.focalLengthY) * totalGeoError * (invZ + by * invZ2) * OUTWARD_SCALE;
  } else {
    pixelErrorX = Math.abs(view.focalLengthX) * totalGeoError * OUTWARD_SCALE;
    pixelErrorY = Math.abs(view.focalLengthY) * totalGeoError * OUTWARD_SCALE;
  }

  const pixelError: number = (hypotBinary64(pixelErrorX, pixelErrorY) + lens) * OUTWARD_SCALE;
  if (pixelError <= view.maxPixelError) {
    return {
      certified: true,
      reason: "certified",
      pixelError,
      pixelErrorX,
      pixelErrorY,
    };
  }
  return reject("pixel_error_exceeded", pixelError, pixelErrorX, pixelErrorY);
}
