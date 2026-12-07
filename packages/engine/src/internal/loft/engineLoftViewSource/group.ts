import type {
  AutoMovieLoftViewSourceOutlines,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { curve } from "./curve";

/** Admit every quarter, even after another fails. */
export function group(
  outlines: readonly IAutoMovieViewPart.IOutline[],
  ends: IAutoMovieViewOutline.IEnds,
  name: string,
  diagnostics: IAutoMovieViewOutline.IFailure[],
): AutoMovieLoftViewSourceOutlines | null {
  const values: (IAutoMovieViewOutline.IOutline | null)[] = outlines.map(
    (
      outline: IAutoMovieViewPart.IOutline,
      q: number,
    ): IAutoMovieViewOutline.IOutline | null =>
      curve(outline, ends, `${name} ${q}`, diagnostics),
  );
  if (
    values.length !== 4 ||
    values.some(
      (value: IAutoMovieViewOutline.IOutline | null): boolean => value === null,
    )
  )
    return null;
  return [values[0]!, values[1]!, values[2]!, values[3]!];
}
