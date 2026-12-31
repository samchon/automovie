import type { IAutoMovieModelLimit } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { catalogueSizing } from "../authored-measures/catalogueSizing";
import { HANDHELD_DEVICE_UNITS } from "../handheld-electronics/HANDHELD_DEVICE_UNITS";
import type { IObjectPart } from "../object-parts/IObjectPart";

type Dimension = keyof typeof HANDHELD_DEVICE_UNITS;
type Figures = Readonly<Partial<Record<Dimension, number>>>;

/** The compiler selects the maker's case. A resized case weighs by its materials. */
export function deviceCase(
  family: string,
  model: string,
  models: Readonly<Record<string, Figures>>,
  params: Readonly<Partial<Record<Exclude<Dimension, "mass">, IObjectPart.Measure>>> & {
    readonly sizes?: "published" | "specimen";
    readonly mass?: IObjectPart.Measure;
    readonly kg?: number;
  },
) {
  const statedMass: IObjectPart.Measure | undefined = params.kg ?? params.mass;
  if (params.sizes === "specimen") {
    const size = {} as Record<Dimension, IObjectPart.Measure>;
    const bindings: Partial<Record<Dimension, IObjectPart.Measure>> = {};
    const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
    for (const key of Object.keys(HANDHELD_DEVICE_UNITS) as Dimension[]) {
      size[key] = { dimension: key };
      const value = key === "mass" ? statedMass : params[key];
      if (value !== undefined) bindings[key] = value;
      limits[key] = AutoMovieArchetypeDraw.limitRange<Dimension>(
        HANDHELD_DEVICE_UNITS[key],
        0,
        null,
        `The specimen has a ${key}.`,
        { open: "minimum", required: true },
      );
    }
    return {
      size,
      kg: statedMass,
      sizing: {
        bindings,
        draw: AutoMovieArchetypeDraw.draw({
          family,
          units: HANDHELD_DEVICE_UNITS,
          limits,
        }),
      },
    };
  }
  const { size, sizing } = catalogueSizing<Dimension>(
    family,
    model,
    HANDHELD_DEVICE_UNITS,
    models,
    { ...params, ...(statedMass === undefined ? {} : { mass: statedMass }) },
  );
  const original = params.width === undefined && params.height === undefined && params.thickness === undefined;
  return { size, kg: statedMass ?? (original ? size.mass : undefined), sizing };
}
