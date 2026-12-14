import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { boxVolume } from "./boxVolume";

/*
 * How much solid a body's parts hold, which is not the volume of its box.
 */
export function solidVolume(parts: readonly IAutoMovieSubjectBox[]): number {
  return parts.reduce(
    (total: number, part: IAutoMovieSubjectBox): number =>
      total + boxVolume(part),
    0,
  );
}
