import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";

/** Least part of a variance that is a measure's own, as in the fit of the table. */
const LEAST: number = 0.005;

function prepare(sex: AutoMovieHumanSex) {
  const rows = Object.entries(HUMAN_MEASURE_TABLE[sex]).map(
    ([key, [mean, spread, ...loadings]]) => {
      const common: number = loadings.reduce(
        (sum, value) => sum + value * value,
        0,
      );
      return Object.freeze({
        name: key as HumanMeasureName,
        mean: mean!,
        spread: spread!,
        loadings: Object.freeze(loadings),
        own: Math.max(LEAST, 1 - common),
      });
    },
  );
  const byName = Object.fromEntries(
    rows.map((row) => [
      row.name,
      row,
    ]),
  ) as Record<HumanMeasureName, typeof rows[number]>;
  return Object.freeze({
    rows: Object.freeze(rows),
    byName: Object.freeze(byName),
  });
}

/** The two fixed populations, in survey order. No observations or estimates belong to this table. */
export const HUMAN_MEASURE_ROWS = Object.freeze({
  female: prepare("female"),
  male: prepare("male"),
});
