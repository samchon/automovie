import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { setOwnProperty } from "../../records/setOwnProperty";
import type { IBoundPartTree } from "./IBoundPartTree";

/** Keep the same occurrence name on a measurement, its source and its unit. */
export function collectPartDraws() {
  const dimensions: Record<string, number> = {};
  const units: Record<string, AutoMovieModelUnit> = {};
  const bands: Record<string, IAutoMovieModelBand> = {};
  const models: Record<string, string> = {};
  const figures: Record<string, string> = {};
  const drawn: IBoundPartTree["drawn"] = { dimensions, provenance: { units, bands, models, figures } };
  function add(path: readonly string[], resolved: IBoundPartTree["drawn"]): void {
    const prefix: string = path.length === 1 ? "" : path.slice(1).join("/") + "/";
    const { provenance } = resolved;
    for (const [name, value] of Object.entries(resolved.dimensions))
      if (value !== undefined) setOwnProperty(dimensions, prefix + name, value);
    for (const [name, unit] of Object.entries(provenance.units))
      if (unit !== undefined) setOwnProperty(units, prefix + name, unit);
    for (const [name, band] of Object.entries(provenance.bands))
      if (band !== undefined) setOwnProperty(bands, prefix + name, band);
    for (const [name, option] of Object.entries(provenance.models))
      setOwnProperty(models, prefix + name, option);
    for (const [name, axis] of Object.entries(provenance.figures))
      if (axis !== undefined)
        setOwnProperty(figures, prefix + name, Object.hasOwn(provenance.models, axis) ? prefix + axis : axis);
  }
  return { drawn, add };
}
