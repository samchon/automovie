import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { jet } from "../engineViewParameter/jet";
import { mapStation } from "../engineViewParameter/mapStation";
import type { IOutlineStation } from "./IOutlineStation";

/** Return null outside the source domain, before evaluating any spline. */
export function readOutlineStation(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): IOutlineStation | null {
  const x: number | null = mapStation(parameter, station);
  if (x === null) return null;
  return { x, change: jet(parameter, station), span: -1 };
}
