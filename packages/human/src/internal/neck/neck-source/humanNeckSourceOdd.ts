/**
 * Original sine series, whose full-period mean is zero.
 */
export function humanNeckSourceOdd(values: readonly number[], phase: number): number {
  const len: number = values.length;
  if (len === 0) return 0;
  const c1: number = Math.cos(phase);
  const s1: number = Math.sin(phase);
  const twoC: number = 2 * c1;
  let sPrev: number = 0;
  let sCur: number = s1;
  let sum: number = 0;
  for (let k: number = 0; k < len; ++k) {
    sum += values[k]! * sCur;
    if (k + 1 < len) {
      const sNext: number = twoC * sCur - sPrev;
      sPrev = sCur;
      sCur = sNext;
    }
  }
  return sum;
}
