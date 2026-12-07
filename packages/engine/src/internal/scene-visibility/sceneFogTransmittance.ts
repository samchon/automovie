import type { IAutoMovieFog } from "@automovie/interface";

export function sceneFogTransmittance(
  fog: IAutoMovieFog | null | undefined,
  depthMeters: number,
): number {
  if (fog === null || fog === undefined) return 1;
  const opticalDepth: number = fog.density * depthMeters;
  return Math.exp(-(opticalDepth * opticalDepth));
}
