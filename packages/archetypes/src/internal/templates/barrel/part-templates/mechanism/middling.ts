import type {
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { publishedSize } from "../../authored-measures/publishedSize";
import type { PartMeasure } from "./PartMeasure";
import { least } from "./least";
import { plus } from "./plus";
import { times } from "./times";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";

/** A published size, or the middle of a published range or observation set. */
export function middling(figure: IAutoMovieModelBand | IAutoMovieModelValue): PartMeasure;
export function middling<Name extends string>(
  figure: IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures<Name>,
): PartMeasure | undefined;
export function middling<Name extends string>(
  figure: IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures<Name>,
): PartMeasure | undefined {
  if (!("rows" in figure)) return publishedSize(figure);
  let low: PartMeasure | undefined = figure.least;
  let high: PartMeasure | undefined = figure.most;
  for (const row of Object.values(figure.rows)) {
    const value = row?.[figure.dimension];
    if (value === undefined) continue;
    if (figure.least === undefined)
      low = low === undefined ? value : least(low, value);
    if (figure.most === undefined)
      high = high === undefined ? value : AutoMovieArchetypeMeasure.greatest<string>([high, value]);
  }
  return low === undefined || high === undefined ? undefined : times(0.5, plus(low, high));
}
