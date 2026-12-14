import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { wrap } from "./wrap";

/** Phase width of a relief window; an empty interval spans the full turn. */
export function width(relief: IAutoMovieLoftRelief): number {
  const w: number = wrap(relief.phases.end - relief.phases.start);
  return w === 0 ? 2 * Math.PI : w;
}
