import type { IAutoMovieHumanNeckPrior } from "@automovie/interface";

/**
 * Retained XZ polygon normalization; it is not the nonplanar row's 3D length.
 */
export function humanNeckSourcePerimeter(
  ring: IAutoMovieHumanNeckPrior.IRing,
  aspect: number,
  order: number,
): number {
  const rx: readonly number[] = ring.x;
  const rz: readonly number[] = ring.z;
  const xLen: number = rx.length;
  const zLen: number = rz.length;
  const maxK: number = Math.max(xLen - 1, zLen);
  let prevX: number = 0;
  for (let k: number = 0; k < xLen; ++k) prevX += rx[k]!;
  prevX *= aspect;
  let prevZ: number = 0;
  const step: number = (2 * Math.PI) / order;
  let sum: number = 0;
  for (let j: number = 1; j <= order; ++j) {
    const phase: number = step * j;
    const c1: number = Math.cos(phase);
    const s1: number = Math.sin(phase);
    const twoC: number = 2 * c1;
    // Chebyshev recurrence for cos(k * phase) and sin(k * phase).
    let cPrev: number = 1;
    let cCur: number = c1;
    let sPrev: number = 0;
    let sCur: number = s1;
    let xVal: number = xLen > 0 ? rx[0]! : 0;
    let zVal: number = 0;
    for (let k: number = 1; k <= maxK; ++k) {
      if (k < xLen) xVal += rx[k]! * cCur;
      if (k <= zLen) zVal += rz[k - 1]! * sCur;
      if (k < maxK) {
        const cNext: number = twoC * cCur - cPrev;
        const sNext: number = twoC * sCur - sPrev;
        cPrev = cCur;
        cCur = cNext;
        sPrev = sCur;
        sCur = sNext;
      }
    }
    const nextX: number = aspect * xVal;
    const dx: number = nextX - prevX;
    const dz: number = zVal - prevZ;
    sum += Math.sqrt(dx * dx + dz * dz);
    prevX = nextX;
    prevZ = zVal;
  }
  return sum;
}
