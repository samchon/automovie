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
    readonly kg?: number;
  },
) {
  const { size, sizing } = catalogueSizing<Dimension>(family, model, HANDHELD_DEVICE_UNITS, models, params);
  const original = params.width === undefined && params.height === undefined && params.thickness === undefined;
  return { size, kg: params.kg ?? (original ? size.mass : undefined), sizing };
}
