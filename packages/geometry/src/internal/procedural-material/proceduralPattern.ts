import type { IAutoMovieProceduralSurface } from "@automovie/interface";

import { clampUnitInterval } from "../scalar-arithmetic/scalarArithmetic/clampUnitInterval";
import { evaluateProceduralPattern } from "./evaluateProceduralPattern";

export function proceduralPattern(
  surface: Pick<IAutoMovieProceduralSurface, "pattern" | "seed" | "scale">,
  point: readonly [number, number, number],
): number {
  const s: number = surface.scale;
  return clampUnitInterval(
    evaluateProceduralPattern(surface.pattern, surface.seed, [
      point[0] / s,
      point[1] / s,
      point[2] / s,
    ]),
  );
}
