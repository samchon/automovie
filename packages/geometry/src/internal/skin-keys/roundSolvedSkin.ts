import type { IAutoMovieSkinSurface } from "@automovie/interface";

import { INT16_STEPS } from "./INT16_STEPS";
import type { ISolvedSkin } from "./ISolvedSkin";

/**
 * Round a lit surface to the 16-bit steps that a stored key has. The largest displacement gives the unit.
 * The solver keeps every addition to a normal within the steps.
 */
export function roundSolvedSkin(solved: ISolvedSkin): IAutoMovieSkinSurface {
  const { corrected, shading, vertices, shifts, shaded, turns, missed }: ISolvedSkin = solved;
  let most: number = 0;
  for (let i: number = 0; i < corrected.length; ++i)
    most = Math.max(most, Math.abs(corrected[i]!));
  const unit: number = most / INT16_STEPS;
  return {
    corrected: Int16Array.from(corrected, (value) => (unit === 0
      ? 0
      : Math.round(value / unit))),
    unit,
    shading: Int16Array.from(shading, (value) => Math.round(value)),
    vertices,
    shifts,
    shaded,
    turns,
    ...(missed && { missed }),
  };
}
