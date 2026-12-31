import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IProjectedMeshErrorCertificate } from "./IProjectedMeshErrorCertificate";
import type { IProjectedMeshErrorView } from "./IProjectedMeshErrorView";
import type { IReducedMeshCertificate } from "./IReducedMeshCertificate";
import { resolveProjectedMeshError } from "./resolveProjectedMeshError";

/** Nonnegative bounds include subnormal rounding and saturate on overflow. */
function upper(value: number): number {
  return value >= Number.MAX_VALUE ? Infinity : adjacentFloat64(value, true);
}

function product(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : upper(a * b);
}

function sum(a: number, b: number): number {
  return a === 0 ? b : b === 0 ? a : upper(a + b);
}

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

  const totalGeoError: number = sum(certificate.twoSidedError, deformation);
  let pixelErrorX: number;
  let pixelErrorY: number;
  let extreme: boolean = totalGeoError === Infinity;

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
    // Factor out 1/z. Squaring a tiny reciprocal first can erase the
    // lateral term even when the extent and depth have the same scale.
    const relative: number = totalGeoError === 0 ? 0 : upper(totalGeoError / z);
    const axis = (focal: number, extent: number): number => {
      const base: number = product(Math.abs(focal), relative);
      const lateral: number = extent === 0 ? 0 : upper(extent / z);
      // A later large factor can amplify a subnormal intermediate. A large
      // ratio can overflow before its small multiplier is applied.
      if ((relative > 0 && relative < MINIMUM_NORMAL_BINARY64) ||
          (base > 0 && base < MINIMUM_NORMAL_BINARY64) ||
          Math.max(relative, lateral) === Infinity) extreme = true;
      return product(base, sum(1, lateral));
    };
    pixelErrorX = axis(view.focalLengthX, bx);
    pixelErrorY = axis(view.focalLengthY, by);
  } else {
    pixelErrorX = product(Math.abs(view.focalLengthX), totalGeoError);
    pixelErrorY = product(Math.abs(view.focalLengthY), totalGeoError);
  }

  // The deterministic length has a three-ulp error allowance.
  const radial: number = Math.max(pixelErrorX, pixelErrorY) === Infinity
    ? Infinity
    : hypotBinary64(pixelErrorX, pixelErrorY);
  const pixelError: number = sum(radial === 0 ? 0 : upper(upper(upper(radial))), lens);
  if (pixelError <= view.maxPixelError) {
    return {
      certified: true,
      reason: "certified",
      pixelError,
      pixelErrorX,
      pixelErrorY,
    };
  }
  // Each ordinary axis uses at most six rounded operations with one
  // outward step apiece. Include both axes, length and lens addition.
  // The additive term also covers final subnormal pixel coordinates.
  if (extreme || pixelError === Infinity ||
      pixelError - view.maxPixelError <= 64 * (Number.EPSILON * pixelError + Number.MIN_VALUE))
    return resolveProjectedMeshError(certificate.twoSidedError, deformation, lens, view);
  return reject("pixel_error_exceeded", pixelError, pixelErrorX, pixelErrorY);
}
