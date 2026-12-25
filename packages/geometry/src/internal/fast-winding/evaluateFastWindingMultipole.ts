/**
 * Evaluate the order-2 dipole/quadrupole/octupole solid-angle Taylor expansion at offset
 * `(qx, qy, qz)` from a node's area-weighted centroid (Barill et al. SIGGRAPH 2018).
 *
 * Returns `null` on overflow so the caller descends to children.
 */
export function evaluateFastWindingMultipole(
  fwn: Float64Array,
  fo: number,
  qx: number,
  qy: number,
  qz: number,
  q2: number,
): number | null {
  // A squared distance that overflows gives a zero inverse distance.
  if (q2 === Infinity) return 0;
  const iq2: number = 1 / q2;
  const iq4: number = iq2 * iq2;
  if (iq4 === Infinity) return null;
  const iq: number = Math.sqrt(iq2);
  const rx: number = qx * iq;
  const ry: number = qy * iq;
  const rz: number = qz * iq;
  const r2x: number = rx * rx;
  const r2y: number = ry * ry;
  const r2z: number = rz * rz;
  const w0: number =
    -iq2 * (rx * fwn[fo + 4]! + ry * fwn[fo + 5]! + rz * fwn[fo + 6]!);
  const nxx: number = fwn[fo + 7]!;
  const nyy: number = fwn[fo + 8]!;
  const nzz: number = fwn[fo + 9]!;
  const w1: number =
    iq2 *
    iq *
    (nxx +
      nyy +
      nzz -
      3 *
        (r2x * nxx +
          r2y * nyy +
          r2z * nzz +
          rx * ry * (fwn[fo + 10]! + fwn[fo + 11]!) +
          ry * rz * (fwn[fo + 12]! + fwn[fo + 13]!) +
          rz * rx * (fwn[fo + 14]! + fwn[fo + 15]!)));
  const nxxx: number = fwn[fo + 16]!;
  const nyyy: number = fwn[fo + 17]!;
  const nzzz: number = fwn[fo + 18]!;
  const m2xxy: number = fwn[fo + 20]!;
  const m2xxz: number = fwn[fo + 21]!;
  const m2yyz: number = fwn[fo + 22]!;
  const m2yyx: number = fwn[fo + 23]!;
  const m2zzx: number = fwn[fo + 24]!;
  const m2zzy: number = fwn[fo + 25]!;
  const t0x: number = 3 * nxxx + m2yyx + m2zzx;
  const t0y: number = 3 * nyyy + m2zzy + m2xxy;
  const t0z: number = 3 * nzzz + m2xxz + m2yyz;
  const t1x: number = ry * m2xxy + rz * m2xxz;
  const t1y: number = rz * m2yyz + rx * m2yyx;
  const t1z: number = rx * m2zzx + ry * m2zzy;
  const w2: number =
    iq4 *
    (1.5 * (rx * t0x + ry * t0y + rz * t0z) -
      7.5 *
        (r2x * rx * nxxx +
          r2y * ry * nyyy +
          r2z * rz * nzzz +
          rx * ry * rz * fwn[fo + 19]! +
          r2x * t1x +
          r2y * t1y +
          r2z * t1z));
  const contrib: number = w0 + w1 + w2;
  // Descend if the expansion overflowed, including opposite overflowing terms.
  return Math.abs(contrib) < Infinity ? contrib : null;
}
