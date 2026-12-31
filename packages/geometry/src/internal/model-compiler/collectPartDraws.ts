import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { MODEL_UNIT_EXPONENTS } from "../model-draw/MODEL_UNIT_EXPONENTS";
import type { IModelDraw } from "../model-draw/IModelDraw";
import { setOwnProperty } from "../part-model/setOwnProperty";

/** Accumulate the quantities of active occurrences without modifying a retained child. */
export function collectPartDraws(bound?: IModelDraw) {
  const dimensions: Record<string, number | undefined> = { ...bound?.dimensions };
  const units: Record<string, AutoMovieModelUnit | undefined> = { ...bound?.provenance.units };
  const bands: Record<string, IAutoMovieModelBand | undefined> = { ...bound?.provenance.bands };
  const figures: Record<string, string | undefined> = { ...bound?.provenance.figures };
  const models: Record<string, string> = { ...bound?.provenance.models };
  function append(path: readonly string[], draw: IModelDraw): void {
    const prefix: string = path.length > 1 ? path.slice(1).join("/") + "/" : "";
    for (const [name, value] of Object.entries(draw.dimensions))
      setOwnProperty(dimensions, prefix + name, value);
    for (const [name, unit] of Object.entries(draw.provenance.units))
      setOwnProperty(units, prefix + name, unit);
    for (const [name, band] of Object.entries(draw.provenance.bands))
      setOwnProperty(bands, prefix + name, band);
    for (const [name, option] of Object.entries(draw.provenance.models))
      setOwnProperty(models, prefix + name, option);
    for (const [name, axis] of Object.entries(draw.provenance.figures))
      if (axis !== undefined)
        setOwnProperty(figures, prefix + name, Object.hasOwn(draw.provenance.models, axis) ? prefix + axis : axis);
  }
  function isUnit(unit: string): unit is AutoMovieModelUnit {
    return unit !== "kg/s2" && Object.hasOwn(MODEL_UNIT_EXPONENTS, unit);
  }
  function solved(path: readonly string[], name: string, value: number, unit: string): void {
    const key: string = [...path.slice(1), name].join("/");
    setOwnProperty(dimensions, key, value);
    if (isUnit(unit)) setOwnProperty(units, key, unit);
  }
  function finish(mass?: number): IModelDraw {
    if (mass !== undefined) {
      dimensions.mass ??= mass;
      units.mass ??= "kg";
    }
    return { dimensions, provenance: { units, models, bands, figures } };
  }
  return { append, finish, solved };
}
