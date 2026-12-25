/**
 * Sum two nonoverlapping binary64 expansions eliminating zero components
 * (Shewchuk `fast_expansion_sum_zeroelim`).
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * operation, `src/util.js:6-64` at 4b3c7422fd (Unlicense / Public Domain)
 */
export function shewchukSum(
  elen: number,
  e: Float64Array,
  flen: number,
  f: Float64Array,
  h: Float64Array,
): number {
  let Q: number;
  let Qnew: number;
  let hh: number;
  let bvirt: number;
  let enow: number = e[0]!;
  let fnow: number = f[0]!;
  let eindex: number = 0;
  let findex: number = 0;
  if ((fnow > enow) === (fnow > -enow)) {
    Q = enow;
    enow = e[++eindex]!;
  } else {
    Q = fnow;
    fnow = f[++findex]!;
  }
  let hindex: number = 0;
  if (eindex < elen && findex < flen) {
    if ((fnow > enow) === (fnow > -enow)) {
      Qnew = enow + Q;
      hh = Q - (Qnew - enow);
      enow = e[++eindex]!;
    } else {
      Qnew = fnow + Q;
      hh = Q - (Qnew - fnow);
      fnow = f[++findex]!;
    }
    Q = Qnew;
    if (hh !== 0) h[hindex++] = hh;
    while (eindex < elen && findex < flen) {
      if ((fnow > enow) === (fnow > -enow)) {
        Qnew = Q + enow;
        bvirt = Qnew - Q;
        hh = Q - (Qnew - bvirt) + (enow - bvirt);
        enow = e[++eindex]!;
      } else {
        Qnew = Q + fnow;
        bvirt = Qnew - Q;
        hh = Q - (Qnew - bvirt) + (fnow - bvirt);
        fnow = f[++findex]!;
      }
      Q = Qnew;
      if (hh !== 0) h[hindex++] = hh;
    }
  }
  while (eindex < elen) {
    Qnew = Q + enow;
    bvirt = Qnew - Q;
    hh = Q - (Qnew - bvirt) + (enow - bvirt);
    enow = e[++eindex]!;
    Q = Qnew;
    if (hh !== 0) h[hindex++] = hh;
  }
  while (findex < flen) {
    Qnew = Q + fnow;
    bvirt = Qnew - Q;
    hh = Q - (Qnew - bvirt) + (fnow - bvirt);
    fnow = f[++findex]!;
    Q = Qnew;
    if (hh !== 0) h[hindex++] = hh;
  }
  if (Q !== 0 || hindex === 0) h[hindex++] = Q;
  return hindex;
}
