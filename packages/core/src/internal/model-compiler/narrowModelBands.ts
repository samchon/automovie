import type { IAutoMovieModelBand } from "@automovie/interface";

import type { IModelSelection } from "./IModelSelection";
import { createModelError } from "./createModelError";

/**
 * Keep of each open range what the selected options allow.
 *
 * The overlap takes the greatest minimum and the least maximum, as
 * json-schema-merge-allof `ea2e48ee34` (`src/index.js`, `defaultResolvers`)
 * merges two schemas that must both hold. Unlike it, ranges that do not overlap
 * are a finding.
 *
 * @param family The family's name, which a finding carries.
 * @throws {Error} If an option narrows a dimension this variant lacks, or in
 *   another unit.
 */
export function narrowModelBands(
  family: string,
  { narrows, bands, figures, errors }: IModelSelection,
): void {
  for (const [name, band] of narrows) {
    if (Object.hasOwn(figures, name)) continue;
    const open: IAutoMovieModelBand | undefined = bands[name];
    if (open === undefined)
      throw new Error(`Model ${family} narrows ${name}, which has no range`);
    if (open.unit !== band.unit)
      throw new Error(
        `Model ${family} narrows ${name} in "${band.unit}", but draws it in "${open.unit}"`,
      );
    const minimum: number = Math.max(open.minimum, band.minimum);
    const maximum: number = Math.min(open.maximum, band.maximum);
    if (minimum > maximum) {
      errors.push(
        createModelError({
          kind: "parameter",
          archetype: family,
          axis: name,
          value: [band.minimum, band.maximum],
          feasible: {
            kind: "range",
            minimum: open.minimum,
            maximum: open.maximum,
            unit: open.unit,
          },
          reason: `the ${name} of ${band.source} lies outside that of ${open.source}`,
          fix: "choose options made for each other",
        }),
      );
      continue;
    }
    bands[name] = {
      minimum,
      maximum,
      unit: open.unit,
      ...(open.whole === true || band.whole === true ? { whole: true } : {}),
      source:
        open.source === band.source
          ? open.source
          : `${open.source}; ${band.source}`,
      ...(open.provisional === true || band.provisional === true
        ? { provisional: true }
        : {}),
    };
  }
}
