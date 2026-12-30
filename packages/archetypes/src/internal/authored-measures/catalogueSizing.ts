import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartUse,
} from "@automovie/interface";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Figures<D extends string> = Readonly<Partial<Record<D, number>>>;

/** Bind stated sizes from the parent and leave the other figures to the chosen model. */
export function catalogueSizing<D extends string>(
  family: string,
  model: string,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  models: Readonly<Record<string, Figures<D>>>,
  stated: Readonly<Partial<Record<D, Measure | undefined>>>,
  reference: Readonly<Partial<Record<D, Measure>>> = {},
) {
  const size = {} as Record<D, Measure>;
  const bindings: Record<string, Measure> = {};
  for (const key of Object.keys(units) as D[]) {
    size[key] = { dimension: key };
    const value = stated[key] ?? reference[key];
    if (value !== undefined) bindings[key] = value;
  }
  const options = Object.fromEntries(Object.entries(models).map(([name, row]) => {
    const figures: Record<string, number> = {};
    for (const key of Object.keys(row) as D[]) {
      const value = row[key];
      if (value !== undefined && !Object.hasOwn(bindings, key)) figures[key] = value;
    }
    return [name, { figures }] as const;
  }));
  const sizing = {
    bindings,
    draw: { family, units, choices: { model: { value: model, options } } },
  } satisfies Pick<IAutoMoviePartUse, "bindings" | "draw">;
  return { size, sizing };
}
