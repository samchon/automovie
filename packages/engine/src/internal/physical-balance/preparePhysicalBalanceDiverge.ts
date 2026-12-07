import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePhysicalBalanceNearest } from "./preparePhysicalBalanceNearest";

export function preparePhysicalBalanceDiverge(
  capture: IAutoMovieVector3,
  polygon: readonly IAutoMovieVector3[],
): (ahead: number) => IAutoMovieVector3 {
  if (polygon.length === 0) return (): IAutoMovieVector3 => ({ ...capture });
  const pressure: IAutoMovieVector3 = preparePhysicalBalanceNearest(polygon)(
    capture,
  );
  return (ahead: number): IAutoMovieVector3 => {
    if (ahead <= 0) return { ...capture };
    const growth: number = Math.exp(ahead);
    return {
      x: pressure.x + (capture.x - pressure.x) * growth,
      y: capture.y,
      z: pressure.z + (capture.z - pressure.z) * growth,
    };
  };
}
