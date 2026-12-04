import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { wrap } from "./wrap";

export function width(relief: IAutoMovieLoftRelief): number {
  const w: number = wrap(relief.phases.end - relief.phases.start);
  return w === 0 ? 2 * Math.PI : w;
}
