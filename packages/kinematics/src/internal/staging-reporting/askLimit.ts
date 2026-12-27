import type { AutoMovieStagingUnit } from "@automovie/interface";

import type { IAskedLimit } from "./IAskedLimit";

/** A limit whose questions all have to be kept, at every second and as a whole. */
export function askLimit(
  part: string,
  field: string,
  value: number,
  unit: AutoMovieStagingUnit,
  ask: IAskedLimit["ask"],
): IAskedLimit {
  return {
    part,
    field,
    limit: { value, unit },
    direction: null,
    any: false,
    without: [],
    cuts: [],
    kept: false,
    ask,
  };
}
