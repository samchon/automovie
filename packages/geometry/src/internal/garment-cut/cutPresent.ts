import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { ICutSource } from "./ICutSource";

export function cutPresent(
  values: ICutSource<number>,
  condition?: IAutoMovieGarmentDeclaration.IPresence,
): boolean {
  if (!condition) return true;
  const figure: number | undefined = values.get(condition.figure);
  if (figure === undefined)
    throw new RangeError(`Missing condition figure ${condition.figure}`);
  return condition.positive === (figure > 0);
}
