/**
 * Original cosine series including its mean term.
 */
export function humanNeckSourceEven(values: readonly number[], phase: number): number {
  const len: number = values.length;
  if (len === 0) return 0;
  let sum: number = values[0]!;
  if (len === 1) return sum;
  const c1: number = Math.cos(phase);
  const twoC: number = 2 * c1;
  let cPrev: number = 1;
  let cCur: number = c1;
  for (let k: number = 1; k < len; ++k) {
    sum += values[k]! * cCur;
    if (k + 1 < len) {
      const cNext: number = twoC * cCur - cPrev;
      cPrev = cCur;
      cCur = cNext;
    }
  }
  return sum;
}
