import type {
  IAutoMovieModelBand,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

/** A catalogue estimate identifies a missing input. Only measured bands can be drawn. */
export function furnitureOptions<Kind extends string, Dimension extends string>(
  catalogue: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>>,
): Readonly<Record<Kind, IAutoMovieModelOption<Dimension>>> {
  const options = {} as Record<Kind, IAutoMovieModelOption<Dimension>>;
  for (const kind of Object.keys(catalogue) as Kind[]) {
    const bands: Partial<Record<Dimension, IAutoMovieModelBand>> = {};
    const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
    for (const name of Object.keys(catalogue[kind]) as Dimension[]) {
      const band = catalogue[kind][name];
      if (!band) continue;
      if ("provisional" in band && band.provisional)
        limits[name] = {
          required: true,
          unit: band.unit,
          minimum: 0,
          open: "minimum",
          maximum: null,
          source: `Positive authored ${kind} ${name} in ${band.unit}`,
        };
      else bands[name] = band;
    }
    options[kind] = { bands, limits };
  }
  return options;
}
