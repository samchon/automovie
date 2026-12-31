import type { IAutoMovieProceduralSurface } from "@automovie/interface";

import { clampUnitInterval } from "../scalar-arithmetic/scalarArithmetic/clampUnitInterval";
import type { ProceduralPoint } from "./ProceduralPoint";
import type { ProceduralSeed } from "./ProceduralSeed";
import { evaluateProceduralPattern } from "./evaluateProceduralPattern";

export function proceduralPattern(
  surface: Pick<IAutoMovieProceduralSurface, "pattern" | "seed" | "scale">,
  point: ProceduralPoint,
  seed: ProceduralSeed = surface.seed,
): number {
  return clampUnitInterval(
    evaluateProceduralPattern(surface.pattern, seed, point, surface.scale),
  );
}
