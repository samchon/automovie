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
  const maxHarmonic: number = Math.max(xLen > 0 ? xLen - 1 : 0, zLen);
  let prevX: number = 0;
  for (let k: number = 0; k < xLen; ++k) prevX += rx[k]!;
  prevX *= aspect;
  let prevZ: number = 0;
  let sum: number = 0;
  // Since x(theta) is even (cos) and z(theta) is odd (sin), the ring is
  // symmetric about z = 0; for even `order`, summing the first half and
  // doubling is exact up to floating-point rounding.
  const even: boolean = (order & 1) === 0;
  const limit: number = even ? order >> 1 : order;
  const step: number = (2 * Math.PI) / order;
  const rx0: number = xLen > 0 ? rx[0]! : 0;
  for (let j: number = 1; j <= limit; ++j) {
    const phase: number = j * step;
    const c1: number = Math.cos(phase);
    const s1: number = Math.sin(phase);
    let ck: number = c1;
    let sk: number = s1;
    let xVal: number = rx0;
    let zVal: number = 0;
    for (let k: number = 1; k <= maxHarmonic; ++k) {
      if (k < xLen) xVal += rx[k]! * ck;
      if (k <= zLen) zVal += rz[k - 1]! * sk;
      const nextC: number = ck * c1 - sk * s1;
      sk = sk * c1 + ck * s1;
      ck = nextC;
    }
    const nextX: number = aspect * xVal;
    const dx: number = nextX - prevX;
    const dz: number = zVal - prevZ;
    sum += Math.sqrt(dx * dx + dz * dz);
    prevX = nextX;
    prevZ = zVal;
  }
  return even ? 2 * sum : sum;
}
