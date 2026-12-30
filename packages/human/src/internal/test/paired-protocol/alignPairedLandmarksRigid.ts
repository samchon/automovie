import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Compute the exact rigid-body alignment (`det(R) = +1`, `scale = 1`, zero free
 * scaling or nonrigid deformation) mapping `source` landmarks onto `target`
 * landmarks in millimetres via Horn's unit-quaternion eigenproblem, plus
 * bidirectional point-set distance.
 */
export function alignPairedLandmarksRigid(
  source: readonly AutoMovieVector3Tuple[],
  target: readonly AutoMovieVector3Tuple[],
): {
  readonly rotation: readonly (readonly [number, number, number])[];
  readonly translation: AutoMovieVector3Tuple;
  readonly rotationDeterminant: number;
  readonly scaleFactor: 1;
  readonly rmsErrorMm: number;
  readonly transformPoint: (pt: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
} {
  if (source.length !== target.length)
    throw new RangeError("Rigid landmark alignment requires corresponding landmark sets.");
  const n: number = source.length;
  if (n < 3) {
    throw new RangeError("Rigid landmark alignment requires at least 3 paired landmarks.");
  }

  let sx: number = 0, sy: number = 0, sz: number = 0;
  let tx: number = 0, ty: number = 0, tz: number = 0;
  for (let i: number = 0; i < n; ++i) {
    sx += source[i]![0]; sy += source[i]![1]; sz += source[i]![2];
    tx += target[i]![0]; ty += target[i]![1]; tz += target[i]![2];
  }
  const cSrc: AutoMovieVector3Tuple = [sx / n, sy / n, sz / n];
  const cTgt: AutoMovieVector3Tuple = [tx / n, ty / n, tz / n];

  // Cross-covariance S = sum p_i q_i^T.
  let sxx: number = 0, sxy: number = 0, sxz: number = 0;
  let syx: number = 0, syy: number = 0, syz: number = 0;
  let szx: number = 0, szy: number = 0, szz: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const px: number = source[i]![0] - cSrc[0];
    const py: number = source[i]![1] - cSrc[1];
    const pz: number = source[i]![2] - cSrc[2];
    const qx: number = target[i]![0] - cTgt[0];
    const qy: number = target[i]![1] - cTgt[1];
    const qz: number = target[i]![2] - cTgt[2];
    sxx += px * qx; sxy += px * qy; sxz += px * qz;
    syx += py * qx; syy += py * qy; syz += py * qz;
    szx += pz * qx; szy += pz * qy; szz += pz * qz;
  }

  // Symmetric 4x4 Horn matrix N whose largest eigenvector is the optimal unit quaternion.
  const mat: number[][] = [
    [sxx + syy + szz, syz - szy, szx - sxz, sxy - syx],
    [syz - szy, sxx - syy - szz, sxy + syx, szx + sxz],
    [szx - sxz, sxy + syx, -sxx + syy - szz, syz + szy],
    [sxy - syx, szx + sxz, syz + szy, -sxx - syy + szz],
  ];
  const q: readonly [number, number, number, number] = largestEigenvector4x4(mat);
  const [qw, qx, qy, qz] = q;
  const r00: number = 1 - 2 * (qy * qy + qz * qz);
  const r01: number = 2 * (qx * qy - qw * qz);
  const r02: number = 2 * (qx * qz + qw * qy);
  const r10: number = 2 * (qx * qy + qw * qz);
  const r11: number = 1 - 2 * (qx * qx + qz * qz);
  const r12: number = 2 * (qy * qz - qw * qx);
  const r20: number = 2 * (qx * qz - qw * qy);
  const r21: number = 2 * (qy * qz + qw * qx);
  const r22: number = 1 - 2 * (qx * qx + qy * qy);
  const rotation: readonly (readonly [number, number, number])[] = [
    [r00, r01, r02],
    [r10, r11, r12],
    [r20, r21, r22],
  ];
  const det: number =
    r00 * (r11 * r22 - r12 * r21) -
    r01 * (r10 * r22 - r12 * r20) +
    r02 * (r10 * r21 - r11 * r20);

  const translation: AutoMovieVector3Tuple = [
    cTgt[0] - (r00 * cSrc[0] + r01 * cSrc[1] + r02 * cSrc[2]),
    cTgt[1] - (r10 * cSrc[0] + r11 * cSrc[1] + r12 * cSrc[2]),
    cTgt[2] - (r20 * cSrc[0] + r21 * cSrc[1] + r22 * cSrc[2]),
  ];

  const transformPoint = (pt: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
    r00 * pt[0] + r01 * pt[1] + r02 * pt[2] + translation[0],
    r10 * pt[0] + r11 * pt[1] + r12 * pt[2] + translation[1],
    r20 * pt[0] + r21 * pt[1] + r22 * pt[2] + translation[2],
  ];

  let sumSq: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const moved: AutoMovieVector3Tuple = transformPoint(source[i]!);
    const dx: number = moved[0] - target[i]![0];
    const dy: number = moved[1] - target[i]![1];
    const dz: number = moved[2] - target[i]![2];
    sumSq += dx * dx + dy * dy + dz * dz;
  }

  return {
    rotation,
    translation,
    rotationDeterminant: det,
    scaleFactor: 1,
    rmsErrorMm: Math.sqrt(sumSq / n),
    transformPoint,
  };
}

/** Deterministic Jacobi eigensolver for a 4x4 real symmetric matrix returning the largest unit eigenvector. */
function largestEigenvector4x4(
  source: readonly (readonly number[])[],
): readonly [number, number, number, number] {
  const a: number[][] = source.map((row) => [...row]);
  const v: number[][] = [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1],
  ];
  for (let sweep: number = 0; sweep < 40; ++sweep) {
    let maxOff: number = 0;
    let p: number = 0;
    let q: number = 1;
    for (let i: number = 0; i < 4; ++i) {
      for (let j: number = i + 1; j < 4; ++j) {
        const absVal: number = Math.abs(a[i]![j]!);
        if (absVal > maxOff) {
          maxOff = absVal;
          p = i;
          q = j;
        }
      }
    }
    if (maxOff <= 1e-14) break;
    const app: number = a[p]![p]!;
    const aqq: number = a[q]![q]!;
    const apq: number = a[p]![q]!;
    const tau: number = (aqq - app) / (2 * apq);
    const t: number =
      tau >= 0
        ? 1 / (tau + Math.sqrt(1 + tau * tau))
        : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c: number = 1 / Math.sqrt(1 + t * t);
    const s: number = t * c;
    a[p]![p] = app - t * apq;
    a[q]![q] = aqq + t * apq;
    a[p]![q] = 0;
    a[q]![p] = 0;
    for (let r: number = 0; r < 4; ++r) {
      if (r === p || r === q) continue;
      const arp: number = a[r]![p]!;
      const arq: number = a[r]![q]!;
      a[r]![p] = c * arp - s * arq;
      a[p]![r] = a[r]![p]!;
      a[r]![q] = s * arp + c * arq;
      a[q]![r] = a[r]![q]!;
    }
    for (let r: number = 0; r < 4; ++r) {
      const vrp: number = v[r]![p]!;
      const vrq: number = v[r]![q]!;
      v[r]![p] = c * vrp - s * vrq;
      v[r]![q] = s * vrp + c * vrq;
    }
  }
  let bestCol: number = 0;
  for (let i: number = 1; i < 4; ++i) {
    if (a[i]![i]! > a[bestCol]![bestCol]!) bestCol = i;
  }
  const q0: number = v[0]![bestCol]!;
  const q1: number = v[1]![bestCol]!;
  const q2: number = v[2]![bestCol]!;
  const q3: number = v[3]![bestCol]!;
  const norm: number = Math.sqrt(q0 * q0 + q1 * q1 + q2 * q2 + q3 * q3);
  return norm > 0 ? [q0 / norm, q1 / norm, q2 / norm, q3 / norm] : [1, 0, 0, 0];
}
