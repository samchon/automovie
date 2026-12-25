import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { specimenChoice } from "../authored-measures/specimenChoice";

/** A maker's device whole with its measured mass, or one of the author's own. */
export function drawHandheldDevice<D extends string>(
  family: string,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  models: Readonly<Record<string, Readonly<Record<D, number>>>>,
  params: Readonly<Partial<Record<D, number>>> & {
    readonly sizes?: "published" | "specimen";
    readonly model?: string;
  },
  seed: number | undefined,
  limits?: Readonly<Partial<Record<D, IAutoMovieModelLimit<D>>>>,
): IAutoMovieModelDraw<D> {
  // The makers' figures belong to their models, so none is a band.
  const bands: Partial<Record<D, IAutoMovieModelBand>> = {};
  return {
    family,
    units,
    seed,
    fixed: params,
    choices: {
      sizes: specimenChoice<D>(params.sizes, bands, units, limits, {
        choices: {
          model: {
            value: params.model,
            options: Object.fromEntries(
              Object.entries<Readonly<Record<D, number>>>(models).map(
                ([model, figures]) => [model, { figures }],
              ),
            ),
          },
        },
        fixes: Object.keys(units) as D[],
      }),
    },
  };
}
