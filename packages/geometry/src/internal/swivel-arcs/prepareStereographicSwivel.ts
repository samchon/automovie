import type { IAutoMovieVector3 } from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IStereographicSwivel } from "./IStereographicSwivel";
import type { IStereographicSwivelForward } from "./IStereographicSwivelForward";
import type { IStereographicSwivelJacobian } from "./IStereographicSwivelJacobian";

/**
 * Prepare a singularity-free stereographic shoulder-elbow-wrist (SEW) swivel
 * parameterization and its closed-form analytic Jacobian.
 *
 * Parameterizes the zero-swivel reference plane by stereographic projection
 * from a single singularity pole `R` placed strictly outside the reachable arm
 * workspace, with reference tangent `V` orthogonal to `R`.
 *
 * Source: `rpiRobotics/stereo-sew@d691747803` (BSD-3-Clause),
 * `IK_helpers/sew_stereo.m:13-72` (Elias & Wen, IEEE T-RO 2024).
 */
export function prepareStereographicSwivel(
  R: IAutoMovieVector3,
  V: IAutoMovieVector3,
): IStereographicSwivel {
  const rNorm: number = vectorNorm(R.x, R.y, R.z);
  // Detects the normalization's own overflow.
  if (rNorm <= 0 || overflowsBinary64(rNorm))
    throw new RangeError("Stereographic swivel pole R must be a nonzero vector.");
  const rx: number = R.x / rNorm;
  const ry: number = R.y / rNorm;
  const rz: number = R.z / rNorm;

  // Project V orthogonal to unit R and normalize.
  const rDotV: number = rx * V.x + ry * V.y + rz * V.z;
  const vpx: number = V.x - rDotV * rx;
  const vpy: number = V.y - rDotV * ry;
  const vpz: number = V.z - rDotV * rz;
  const vNorm: number = vectorNorm(vpx, vpy, vpz);
  // Detects the orthogonalization's own overflow.
  if (vNorm <= 0 || overflowsBinary64(vNorm))
    throw new RangeError(
      "Stereographic swivel tangent V must not be parallel to pole R.",
    );
  const vx: number = vpx / vNorm;
  const vy: number = vpy / vNorm;
  const vz: number = vpz / vNorm;

  // Precomputed unit cross product R x V for the wrist Jacobian term.
  const rxvx: number = ry * vz - rz * vy;
  const rxvy: number = rz * vx - rx * vz;
  const rxvz: number = rx * vy - ry * vx;

  const rUnit: IAutoMovieVector3 = { x: rx, y: ry, z: rz };
  const vUnit: IAutoMovieVector3 = { x: vx, y: vy, z: vz };

  function forward(
    shoulder: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
  ): IStereographicSwivelForward | null {
    const pswX: number = wrist.x - shoulder.x;
    const pswY: number = wrist.y - shoulder.y;
    const pswZ: number = wrist.z - shoulder.z;
    const lenSw: number = vectorNorm(pswX, pswY, pswZ);
    // Detects subtraction/norm's own overflow.
    if (lenSw <= 0 || overflowsBinary64(lenSw)) return null;
    const eswX: number = pswX / lenSw;
    const eswY: number = pswY / lenSw;
    const eswZ: number = pswZ / lenSw;

    const pseX: number = elbow.x - shoulder.x;
    const pseY: number = elbow.y - shoulder.y;
    const pseZ: number = elbow.z - shoulder.z;
    const lenSe: number = vectorNorm(pseX, pseY, pseZ);
    // Detects subtraction/norm's own overflow.
    if (lenSe <= 0 || overflowsBinary64(lenSe)) return null;
    const dotSwE: number = eswX * pseX + eswY * pseY + eswZ * pseZ;
    const px: number = pseX - dotSwE * eswX;
    const py: number = pseY - dotSwE * eswY;
    const pz: number = pseZ - dotSwE * eswZ;
    const lenP: number = vectorNorm(px, py, pz);
    // Detects projection's own overflow or collinear elbow within binary64 noise.
    if (
      lenP <= DEGENERACY_RELATIVE_TOLERANCE * lenSe ||
      overflowsBinary64(lenP)
    )
      return null;
    const ceX: number = px / lenP;
    const ceY: number = py / lenP;
    const ceZ: number = pz / lenP;

    const dx: number = eswX - rx;
    const dy: number = eswY - ry;
    const dz: number = eswZ - rz;
    const krX: number = dy * vz - dz * vy;
    const krY: number = dz * vx - dx * vz;
    const krZ: number = dx * vy - dy * vx;

    const kxX: number = krY * pswZ - krZ * pswY;
    const kxY: number = krZ * pswX - krX * pswZ;
    const kxZ: number = krX * pswY - krY * pswX;
    const lenKx: number = vectorNorm(kxX, kxY, kxZ);
    // Detects cross product's own overflow or excluded pole alignment e_SW == R.
    if (
      lenKx <= DEGENERACY_RELATIVE_TOLERANCE * lenSw ||
      overflowsBinary64(lenKx)
    )
      return null;
    const exX: number = kxX / lenKx;
    const exY: number = kxY / lenKx;
    const exZ: number = kxZ / lenKx;

    const eyX: number = eswY * exZ - eswZ * exY;
    const eyY: number = eswZ * exX - eswX * exZ;
    const eyZ: number = eswX * exY - eswY * exX;

    const psiRadians: number = Math.atan2(
      ceX * eyX + ceY * eyY + ceZ * eyZ,
      ceX * exX + ceY * exY + ceZ * exZ,
    );
    return {
      psiRadians,
      ex: { x: exX, y: exY, z: exZ },
      ce: { x: ceX, y: ceY, z: ceZ },
    };
  }

  function poleAt(
    shoulder: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
    psiRadians: number,
  ): IAutoMovieVector3 | null {
    const pswX: number = wrist.x - shoulder.x;
    const pswY: number = wrist.y - shoulder.y;
    const pswZ: number = wrist.z - shoulder.z;
    const lenSw: number = vectorNorm(pswX, pswY, pswZ);
    // Detects subtraction/norm's own overflow.
    if (lenSw <= 0 || overflowsBinary64(lenSw)) return null;
    const eswX: number = pswX / lenSw;
    const eswY: number = pswY / lenSw;
    const eswZ: number = pswZ / lenSw;

    const dx: number = eswX - rx;
    const dy: number = eswY - ry;
    const dz: number = eswZ - rz;
    const krX: number = dy * vz - dz * vy;
    const krY: number = dz * vx - dx * vz;
    const krZ: number = dx * vy - dy * vx;

    const kxX: number = krY * pswZ - krZ * pswY;
    const kxY: number = krZ * pswX - krX * pswZ;
    const kxZ: number = krX * pswY - krY * pswX;
    const lenKx: number = vectorNorm(kxX, kxY, kxZ);
    // Detects cross product's own overflow or excluded pole alignment e_SW == R.
    if (
      lenKx <= DEGENERACY_RELATIVE_TOLERANCE * lenSw ||
      overflowsBinary64(lenKx)
    )
      return null;
    const exX: number = kxX / lenKx;
    const exY: number = kxY / lenKx;
    const exZ: number = kxZ / lenKx;

    const eyX: number = eswY * exZ - eswZ * exY;
    const eyY: number = eswZ * exX - eswX * exZ;
    const eyZ: number = eswX * exY - eswY * exX;

    const cosPsi: number = Math.cos(psiRadians);
    const sinPsi: number = Math.sin(psiRadians);
    return {
      x: cosPsi * exX + sinPsi * eyX,
      y: cosPsi * exY + sinPsi * eyY,
      z: cosPsi * exZ + sinPsi * eyZ,
    };
  }

  function jacobian(
    shoulder: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
  ): IStereographicSwivelJacobian | null {
    const wx: number = wrist.x - shoulder.x;
    const wy: number = wrist.y - shoulder.y;
    const wz: number = wrist.z - shoulder.z;
    const normW: number = vectorNorm(wx, wy, wz);
    // Detects subtraction/norm's own overflow.
    if (normW <= 0 || overflowsBinary64(normW)) return null;
    const whX: number = wx / normW;
    const whY: number = wy / normW;
    const whZ: number = wz / normW;

    const dx: number = whX - rx;
    const dy: number = whY - ry;
    const dz: number = whZ - rz;
    const nrX: number = dy * vz - dz * vy;
    const nrY: number = dz * vx - dx * vz;
    const nrZ: number = dx * vy - dy * vx;

    const xcX: number = nrY * wz - nrZ * wy;
    const xcY: number = nrZ * wx - nrX * wz;
    const xcZ: number = nrX * wy - nrY * wx;
    const normXc: number = vectorNorm(xcX, xcY, xcZ);
    // Detects cross product's own overflow or excluded pole alignment e_SW == R.
    if (
      normXc <= DEGENERACY_RELATIVE_TOLERANCE * normW ||
      overflowsBinary64(normXc)
    )
      return null;
    const xhcX: number = xcX / normXc;
    const xhcY: number = xcY / normXc;
    const xhcZ: number = xcZ / normXc;

    const yhcX: number = whY * xhcZ - whZ * xhcY;
    const yhcY: number = whZ * xhcX - whX * xhcZ;
    const yhcZ: number = whX * xhcY - whY * xhcX;

    const ex: number = elbow.x - shoulder.x;
    const ey: number = elbow.y - shoulder.y;
    const ez: number = elbow.z - shoulder.z;
    const normE: number = vectorNorm(ex, ey, ez);
    // Detects subtraction/norm's own overflow.
    if (normE <= 0 || overflowsBinary64(normE)) return null;
    const wDotE: number = whX * ex + whY * ey + whZ * ez;
    const px: number = ex - wDotE * whX;
    const py: number = ey - wDotE * whY;
    const pz: number = ez - wDotE * whZ;
    const normP: number = vectorNorm(px, py, pz);
    // Detects projection's own overflow or collinear elbow within binary64 noise.
    if (
      normP <= DEGENERACY_RELATIVE_TOLERANCE * normE ||
      overflowsBinary64(normP)
    )
      return null;
    const phX: number = px / normP;
    const phY: number = py / normP;
    const phZ: number = pz / normP;

    const wCrossPX: number = whY * phZ - whZ * phY;
    const wCrossPY: number = whZ * phX - whX * phZ;
    const wCrossPZ: number = whX * phY - whY * phX;

    const dPsiDElbow: IAutoMovieVector3 = {
      x: wCrossPX / normP,
      y: wCrossPY / normP,
      z: wCrossPZ / normP,
    };

    const c1: number = (whX * vx + whY * vy + whZ * vz) / normXc;
    const c2: number = (whX * rxvx + whY * rxvy + whZ * rxvz) / normXc;
    const c3: number = wDotE / (normW * normP);
    const dPsiDWrist: IAutoMovieVector3 = {
      x: c1 * yhcX + c2 * xhcX - c3 * wCrossPX,
      y: c1 * yhcY + c2 * xhcY - c3 * wCrossPY,
      z: c1 * yhcZ + c2 * xhcZ - c3 * wCrossPZ,
    };

    return { dPsiDElbow, dPsiDWrist };
  }

  return {
    R: rUnit,
    V: vUnit,
    forward,
    poleAt,
    jacobian,
  };
}

const DEGENERACY_RELATIVE_TOLERANCE: number = 1e-12;

function vectorNorm(x: number, y: number, z: number): number {
  const ax: number = x < 0 ? -x : x;
  const ay: number = y < 0 ? -y : y;
  const az: number = z < 0 ? -z : z;
  const max: number = ax > ay ? (ax > az ? ax : az) : ay > az ? ay : az;
  if (max === 0) return 0;
  if (max > 1e-150 && max < 1e150) return Math.sqrt(x * x + y * y + z * z);
  return Math.hypot(x, y, z);
}
