import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

export function cutPresent(
  values: ReadonlyMap<string, number>,
  condition?: IAutoMovieGarmentDeclaration.IPresence,
): boolean {
  if (!condition) return true;
  const figure: number | undefined = values.get(condition.figure);
  if (figure === undefined)
    throw new RangeError(`Missing condition figure ${condition.figure}`);
  return condition.positive === (figure > 0);
}
