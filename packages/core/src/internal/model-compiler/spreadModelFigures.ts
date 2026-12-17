import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
} from "@automovie/interface";

/**
 * The band from the least to the greatest figure that read models give.
 *
 * `nanmin` and `nanmax` of NumPy `0532af47d6`
 * (`numpy/lib/_nanfunctions_impl.py`) skip what is missing in the same way and
 * find no result where all is missing, which is refused here.
 *
 * @throws {Error} If no model gives the dimension, a figure or a stated end is not
 *   finite, or a stated end leaves a figure out.
 */
export function spreadModelFigures({
  rows,
  dimension,
  unit,
  source,
  least,
  most,
  provisional,
}: IAutoMovieModelFigures): IAutoMovieModelBand {
  const figures: number[] = [];
  for (const [name, row] of Object.entries(rows)) {
    const figure: number | undefined = row?.[dimension];
    if (figure === undefined) continue;
    if (!Number.isFinite(figure))
      throw new Error(`"${name}" gives ${dimension} as ${figure} (${source})`);
    figures.push(figure);
  }
  if (figures.length === 0)
    throw new Error(`no read model gives ${dimension} (${source})`);
  const lowest: number = Math.min(...figures);
  const highest: number = Math.max(...figures);
  const minimum: number = least ?? lowest;
  const maximum: number = most ?? highest;
  if (!(Number.isFinite(minimum) && Number.isFinite(maximum)))
    throw new Error(
      `${dimension} cannot run from ${minimum} to ${maximum} (${source})`,
    );
  if (!(minimum <= lowest && maximum >= highest))
    throw new Error(
      `the read ${dimension} runs from ${lowest} to ${highest}, beyond ${minimum} to ${maximum} (${source})`,
    );
  return {
    minimum,
    maximum,
    unit,
    source,
    ...(provisional === undefined ? {} : { provisional }),
  };
}
