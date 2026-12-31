import type { IAutoMovieModelLimit, IAutoMoviePartUse } from "@automovie/interface";

import { authoredLimit } from "../authored-measures/authoredLimit";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Keep a measurement of the other variant visible to the draw as an inactive input. */
export function checkEquipmentOptions(
  use: Pick<IAutoMoviePartUse, "draw" | "bindings">,
  axis: string,
  selected: string,
  variants: Readonly<Record<string, readonly string[]>>,
  supplied: Readonly<Record<string, IStandingBodies.Measure | undefined>>,
): Pick<IAutoMoviePartUse, "draw" | "bindings"> {
  if (!use.draw) return use;
  const units: Record<string, "m"> = {};
  const bindings: Record<string, IStandingBodies.Measure> = {};
  const options = Object.fromEntries(Object.entries(variants).map(([name, fields]) => {
    const limits: Record<string, IAutoMovieModelLimit> = {};
    for (const key of fields) {
      const value = supplied[key];
      if (value === undefined) continue;
      units[key] = "m";
      bindings[key] = value;
      limits[key] = authoredLimit("m", `The ${name} has a positive ${key}.`);
    }
    return [name, { limits }];
  }));
  if (!Object.keys(bindings).length) return use;
  return {
    bindings: { ...use.bindings, ...bindings },
    draw: {
      ...use.draw,
      units: { ...use.draw.units, ...units },
      choices: { ...use.draw.choices, [axis]: { value: selected, options } },
    },
  };
}
