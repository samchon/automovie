/**
 * Compute all three eigenpairs of a symmetric 3 by 3 matrix in place on six
 * scalar entries via fixed-sweep cyclic Jacobi rotations, with zero heap
 * allocations.
 *
 * Writes eigenvalues into `values[0..2]` in descending order (clamped at zero
 * when `nonnegative` is true for positive semidefinite covariances) and the
 * corresponding unit eigenvectors into `vectors[0..2]`, `vectors[3..5]` and
 * `vectors[6..8]`. Each eigenvector's sign is pinned so its largest-magnitude
 * component is positive, matching `decomposeSingularMatrix`.
 *
 * References: Bullet Physics `btMatrix3x3::diagonalize`
 * (`d3afe76132fc76b0f9b2359cbaef47a3766e7fbb`, `src/LinearMath/btMatrix3x3.h`
 * L707-792, zlib License); G. H. Golub and C. F. Van Loan, *Matrix
 * Computations*, section 8.4.3 (cyclic Jacobi).
 */
export function eigenSymmetric3x3(
  m00: number,
  m01: number,
  m02: number,
  m11: number,
  m12: number,
  m22: number,
  values: Float64Array,
  vectors: Float64Array,
  nonnegative: boolean = true,
): void {
  const scale: number = Math.max(
    Math.abs(m00),
    Math.abs(m01),
    Math.abs(m02),
    Math.abs(m11),
    Math.abs(m12),
    Math.abs(m22),
  );
  if (scale === 0) {
    values[0] = 0;
    values[1] = 0;
    values[2] = 0;
    vectors[0] = 1;
    vectors[1] = 0;
    vectors[2] = 0;
    vectors[3] = 0;
    vectors[4] = 1;
    vectors[5] = 0;
    vectors[6] = 0;
    vectors[7] = 0;
    vectors[8] = 1;
    return;
  }

  const invScale: number = 1 / scale;
  let a00: number = m00 * invScale;
  let a01: number = m01 * invScale;
  let a02: number = m02 * invScale;
  let a11: number = m11 * invScale;
  let a12: number = m12 * invScale;
  let a22: number = m22 * invScale;

  // Eigenvector columns v0, v1, v2 initialized to the identity basis.
  let v00: number = 1;
  let v10: number = 0;
  let v20: number = 0;
  let v01: number = 0;
  let v11: number = 1;
  let v21: number = 0;
  let v02: number = 0;
  let v12: number = 0;
  let v22: number = 1;

  // Fixed 12 cyclic sweeps guarantee quadratic convergence to binary64 machine
  // precision with deterministic execution across all hosts.
  const SWEEPS: number = 12;
  const SKIP: number = 1e-30;
  for (let sweep: number = 0; sweep < SWEEPS; ++sweep) {
    const abs01: number = a01 < 0 ? -a01 : a01;
    const abs02: number = a02 < 0 ? -a02 : a02;
    const abs12: number = a12 < 0 ? -a12 : a12;
    if (abs01 <= SKIP && abs02 <= SKIP && abs12 <= SKIP) break;
    // Pair (0, 1)
    if (abs01 > SKIP) {
      const diff: number = a11 - a00;
      const denom: number =
        diff + (diff < 0 ? -1 : 1) * Math.hypot(diff, 2 * a01);
      const t: number = denom === 0 ? 1 : (2 * a01) / denom;
      const c: number = 1 / Math.hypot(1, t);
      const s: number = c * t;
      a00 -= t * a01;
      a11 += t * a01;
      a01 = 0;
      const na02: number = c * a02 - s * a12;
      const na12: number = s * a02 + c * a12;
      a02 = na02;
      a12 = na12;
      let n0: number = c * v00 - s * v01;
      let n1: number = s * v00 + c * v01;
      v00 = n0;
      v01 = n1;
      n0 = c * v10 - s * v11;
      n1 = s * v10 + c * v11;
      v10 = n0;
      v11 = n1;
      n0 = c * v20 - s * v21;
      n1 = s * v20 + c * v21;
      v20 = n0;
      v21 = n1;
    }

    // Pair (0, 2)
    if (a02 > SKIP || a02 < -SKIP) {
      const diff: number = a22 - a00;
      const denom: number =
        diff + (diff < 0 ? -1 : 1) * Math.hypot(diff, 2 * a02);
      const t: number = denom === 0 ? 1 : (2 * a02) / denom;
      const c: number = 1 / Math.hypot(1, t);
      const s: number = c * t;
      a00 -= t * a02;
      a22 += t * a02;
      a02 = 0;
      const na01: number = c * a01 - s * a12;
      const na12: number = s * a01 + c * a12;
      a01 = na01;
      a12 = na12;
      let n0: number = c * v00 - s * v02;
      let n2: number = s * v00 + c * v02;
      v00 = n0;
      v02 = n2;
      n0 = c * v10 - s * v12;
      n2 = s * v10 + c * v12;
      v10 = n0;
      v12 = n2;
      n0 = c * v20 - s * v22;
      n2 = s * v20 + c * v22;
      v20 = n0;
      v22 = n2;
    }

    // Pair (1, 2)
    if (a12 > SKIP || a12 < -SKIP) {
      const diff: number = a22 - a11;
      const denom: number =
        diff + (diff < 0 ? -1 : 1) * Math.hypot(diff, 2 * a12);
      const t: number = denom === 0 ? 1 : (2 * a12) / denom;
      const c: number = 1 / Math.hypot(1, t);
      const s: number = c * t;
      a11 -= t * a12;
      a22 += t * a12;
      a12 = 0;
      const na01: number = c * a01 - s * a02;
      const na02: number = s * a01 + c * a02;
      a01 = na01;
      a02 = na02;
      let n1: number = c * v01 - s * v02;
      let n2: number = s * v01 + c * v02;
      v01 = n1;
      v02 = n2;
      n1 = c * v11 - s * v12;
      n2 = s * v11 + c * v12;
      v11 = n1;
      v12 = n2;
      n1 = c * v21 - s * v22;
      n2 = s * v21 + c * v22;
      v21 = n1;
      v22 = n2;
    }
  }

  let l0: number = a00 * scale;
  let l1: number = a11 * scale;
  let l2: number = a22 * scale;
  if (nonnegative) {
    if (l0 < 0) l0 = 0;
    if (l1 < 0) l1 = 0;
    if (l2 < 0) l2 = 0;
  }

  // Sort eigenpairs descending with deterministic index tie-breaking (0, 1, 2).
  let i0: number = 0;
  let i1: number = 1;
  let i2: number = 2;
  let e0: number = l0;
  let e1: number = l1;
  let e2: number = l2;
  if (e1 > e0) {
    const te: number = e0;
    e0 = e1;
    e1 = te;
    const ti: number = i0;
    i0 = i1;
    i1 = ti;
  }
  if (e2 > e1) {
    const te: number = e1;
    e1 = e2;
    e2 = te;
    const ti: number = i1;
    i1 = i2;
    i2 = ti;
  }
  if (e1 > e0) {
    const te: number = e0;
    e0 = e1;
    e1 = te;
    const ti: number = i0;
    i0 = i1;
    i1 = ti;
  }

  values[0] = e0;
  values[1] = e1;
  values[2] = e2;

  {
    const x: number = i0 === 0 ? v00 : i0 === 1 ? v01 : v02;
    const y: number = i0 === 0 ? v10 : i0 === 1 ? v11 : v12;
    const z: number = i0 === 0 ? v20 : i0 === 1 ? v21 : v22;
    const ax: number = x < 0 ? -x : x;
    const ay: number = y < 0 ? -y : y;
    const az: number = z < 0 ? -z : z;
    const anchor: number =
      ay > ax && ay >= az ? y : az > ax && az > ay ? z : x;
    if (anchor < 0) {
      vectors[0] = -x;
      vectors[1] = -y;
      vectors[2] = -z;
    } else {
      vectors[0] = x;
      vectors[1] = y;
      vectors[2] = z;
    }
  }
  {
    const x: number = i1 === 0 ? v00 : i1 === 1 ? v01 : v02;
    const y: number = i1 === 0 ? v10 : i1 === 1 ? v11 : v12;
    const z: number = i1 === 0 ? v20 : i1 === 1 ? v21 : v22;
    const ax: number = x < 0 ? -x : x;
    const ay: number = y < 0 ? -y : y;
    const az: number = z < 0 ? -z : z;
    const anchor: number =
      ay > ax && ay >= az ? y : az > ax && az > ay ? z : x;
    if (anchor < 0) {
      vectors[3] = -x;
      vectors[4] = -y;
      vectors[5] = -z;
    } else {
      vectors[3] = x;
      vectors[4] = y;
      vectors[5] = z;
    }
  }
  {
    const x: number = i2 === 0 ? v00 : i2 === 1 ? v01 : v02;
    const y: number = i2 === 0 ? v10 : i2 === 1 ? v11 : v12;
    const z: number = i2 === 0 ? v20 : i2 === 1 ? v21 : v22;
    const ax: number = x < 0 ? -x : x;
    const ay: number = y < 0 ? -y : y;
    const az: number = z < 0 ? -z : z;
    const anchor: number =
      ay > ax && ay >= az ? y : az > ax && az > ay ? z : x;
    if (anchor < 0) {
      vectors[6] = -x;
      vectors[7] = -y;
      vectors[8] = -z;
    } else {
      vectors[6] = x;
      vectors[7] = y;
      vectors[8] = z;
    }
  }
}
