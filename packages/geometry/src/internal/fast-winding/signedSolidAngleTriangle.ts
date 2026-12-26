import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";

/**
 * Signed solid angle of outward-CCW triangle `(a, b, c)` seen from `q` given unit corner
 * direction vectors stored in `vectors` at offsets `a`, `b`, `c` (Van Oosterom & Strackee
 * 1983).
 */
export function signedSolidAngleTriangle(
  vectors: Float64Array,
  a: number,
  b: number,
  c: number,
): number {
  const qax: number = vectors[a]!;
  const qay: number = vectors[a + 1]!;
  const qaz: number = vectors[a + 2]!;
  const qbx: number = vectors[b]!;
  const qby: number = vectors[b + 1]!;
  const qbz: number = vectors[b + 2]!;
  const qcx: number = vectors[c]!;
  const qcy: number = vectors[c + 1]!;
  const qcz: number = vectors[c + 2]!;
  const bax: number = qbx - qax;
  const bay: number = qby - qay;
  const baz: number = qbz - qaz;
  const cax: number = qcx - qax;
  const cay: number = qcy - qay;
  const caz: number = qcz - qaz;
  const num: number =
    qax * (bay * caz - baz * cay) +
    qay * (baz * cax - bax * caz) +
    qaz * (bax * cay - bay * cax);
  if (num === 0) return 0;
  const den: number =
    1 +
    (qax * qbx + qay * qby + qaz * qbz) +
    (qax * qcx + qay * qcy + qaz * qcz) +
    (qbx * qcx + qby * qcy + qbz * qcz);
  return 2 * atan2Binary64(num, den);
}
