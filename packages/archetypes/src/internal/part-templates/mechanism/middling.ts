import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
  IAutoMovieModelValue,
} from "@automovie/interface";

/** A published size, or the middle of a published range or observation set. */
export function middling(figure: IAutoMovieModelBand | IAutoMovieModelValue): number;
export function middling<Name extends string>(
  figure: IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures<Name>,
): number | undefined;
export function middling<Name extends string>(
  figure: IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures<Name>,
): number | undefined {
  if ("value" in figure) return figure.value;
  if ("minimum" in figure) return 0.5 * (figure.minimum + figure.maximum);
  const values: number[] = [];
  for (const row of Object.values(figure.rows)) {
    const value: number | undefined = row?.[figure.dimension];
    if (typeof value === "number") values.push(value);
  }
  const least: number | undefined =
    figure.least ?? (values.length > 0 ? Math.min(...values) : undefined);
  const most: number | undefined =
    figure.most ?? (values.length > 0 ? Math.max(...values) : undefined);
  return least !== undefined && most !== undefined ? 0.5 * (least + most) : undefined;
}
