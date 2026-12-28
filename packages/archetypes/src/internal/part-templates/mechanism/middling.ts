import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
  IAutoMovieModelValue,
} from "@automovie/interface";

/** A published size, or the middle of a published range or observation set. */
export function middling<Name extends string>(
  figure: IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures<Name>,
): number {
  if ("value" in figure) return figure.value;
  if ("minimum" in figure) return 0.5 * (figure.minimum + figure.maximum);
  const values: number[] = [];
  for (const row of Object.values(figure.rows)) {
    const value: number | undefined = row?.[figure.dimension];
    if (typeof value === "number") values.push(value);
  }
  const least: number = figure.least ?? Math.min(...values);
  const most: number = figure.most ?? Math.max(...values);
  return 0.5 * (least + most);
}
