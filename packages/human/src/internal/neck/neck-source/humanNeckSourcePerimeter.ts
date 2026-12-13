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
  let prevX: number = 0;
  for (let k: number = 0; k < xLen; ++k) prevX += rx[k]!;
  prevX *= aspect;
  let prevZ: number = 0;
  let sum: number = 0;
  for (let j: number = 1; j <= order; ++j) {
    const phase: number = (2 * Math.PI * j) / order;
    let xVal: number = 0;
    for (let k: number = 0; k < xLen; ++k)
      xVal += rx[k]! * Math.cos(k * phase);
    let zVal: number = 0;
    for (let k: number = 0; k < zLen; ++k)
      zVal += rz[k]! * Math.sin((k + 1) * phase);
    const nextX: number = aspect * xVal;
    const dx: number = nextX - prevX;
    const dz: number = zVal - prevZ;
    sum += Math.sqrt(dx * dx + dz * dz);
    prevX = nextX;
    prevZ = zVal;
  }
  return sum;
}
