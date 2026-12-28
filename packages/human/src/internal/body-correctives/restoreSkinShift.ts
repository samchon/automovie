/**
 * Add the shift at rest that the blend of the bones carries to a shift in the pose.
 *
 * It is the damped inverse of the blend's 3 by 3 matrix (Nakamura and Hanafusa 1986), so a place that the blend presses flat
 * gets no endless shift.
 *
 * @param matrices Row-major matrices, nine numbers each. @param m Where the one of this point begins.
 * @param x Shift in the pose, with `y` and `z`.
 * @param offsets Takes the shift at rest. @param to Where that of this point begins.
 */
export function restoreSkinShift(
  matrices: Float64Array,
  m: number,
  x: number,
  y: number,
  z: number,
  offsets: Float64Array,
  to: number,
): void {
  if (x === 0 && y === 0 && z === 0) return;
  const a: number = matrices[m]!;
  const b: number = matrices[m + 1]!;
  const c: number = matrices[m + 2]!;
  const d: number = matrices[m + 3]!;
  const e: number = matrices[m + 4]!;
  const f: number = matrices[m + 5]!;
  const g: number = matrices[m + 6]!;
  const h: number = matrices[m + 7]!;
  const i: number = matrices[m + 8]!;
  const volume: number =
    a * (e * i - f * h) + b * (f * g - d * i) + c * (d * h - e * g);
  const x2: number = a * a + b * b + c * c;
  const y2: number = d * d + e * e + f * f;
  const z2: number = g * g + h * h + i * i;
  const xy: number = a * d + b * e + c * f;
  const xz: number = a * g + b * h + c * i;
  const yz: number = d * g + e * h + f * i;
  const square: number = leastSingularSquare(
    x2 + y2 + z2,
    x2 * y2 - xy * xy + x2 * z2 - xz * xz + y2 * z2 - yz * yz,
    volume * volume,
  );
  const share: number = Math.min(1, RESTORE_MOST * Math.sqrt(square));
  const damping: number = (share <= 0.5 ? 0.25 : share * (1 - share)) /
    (RESTORE_MOST *
    RESTORE_MOST);
  const xx: number = x2 + damping;
  const yy: number = y2 + damping;
  const zz: number = z2 + damping;
  const p: number = yy * zz - yz * yz;
  const q: number = xz * yz - xy * zz;
  const r: number = xy * yz - xz * yy;
  const scale: number = 1 / (xx * p + xy * q + xz * r);
  const s: number = xy * xz - xx * yz;
  const u: number = scale * (p * x + q * y + r * z);
  const v: number = scale * (q * x + (xx * zz - xz * xz) * y + s * z);
  const w: number = scale * (r * x + s * y + (xx * yy - xy * xy) * z);
  offsets[to] = offsets[to]! + a * u + d * v + g * w;
  offsets[to + 1] = offsets[to + 1]! + b * u + e * v + h * w;
  offsets[to + 2] = offsets[to + 2]! + c * u + f * v + i * w;
}

function leastSingularSquare(
  sum: number,
  pairs: number,
  product: number,
): number {
  let root: number = 0;
  // Derived: damping acts only for `root < 1 / RESTORE_MOST^2` (1/256) with
  // `|d(damping)/d(root)| <= 1`, so stopping at 1e-4 relative accuracy keeps
  // `damping` within 4e-7 and any 100 mm skin shift within 1e-4 mm (a thousandth
  // of `HUMAN_SKIN_ACCURACY`).
  for (let step: number = 0; step < MAX_STEPS && root * RESTORE_MOST * RESTORE_MOST < 1; ++step) {
    const value: number = product - root * (pairs - root * (sum - root));
    const slope: number = pairs - root * (2 * sum - 3 * root);
    if (!(value > 0 && slope > 0)) return root;
    const nextRoot: number = root + value / slope;
    if (nextRoot - root <= ROOT_TOLERANCE * nextRoot) return nextRoot;
    root = nextRoot;
  }
  return root;
}

const RESTORE_MOST: number = 16;
const ROOT_TOLERANCE: number = 1e-4;
const MAX_STEPS: number = 16;
