import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IUnitStep } from "./IUnitStep";
import { readTerm } from "./readTerm";

/** The share of a step at which a part of what is done at `share` is done. */
export function stepShareAt(step: IUnitStep, share: number, part: number): number {
  const wanted: number = part * readTerm(step, share, "left")[0];
  return AutoMovieGeometryMath.bracketedBisection((at) => readTerm(step, at, "left")[0] < wanted, 0, share, 1e-14);
}
