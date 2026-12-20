import type { IAutoMovieModelProducts } from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** Apply the same body sampling contract to live and detached requests. */
export function skinSamplingFindings(
  construction: IAutoMovieModelProducts.ISkinPreparation["construction"],
  producer: string,
): ReturnType<typeof humanFinding>[] {
  const { chord } = construction;
  if (construction.construction !== "cage") {
    if (chord !== undefined && chord > 0 && Number.isFinite(chord)) return [];
    return [humanFinding(producer, "range", ["chord"], "a positive finite conic chord",
      "Conic construction needs a body tessellation tolerance.")];
  }
  const errors: ReturnType<typeof humanFinding>[] = [];
  function refuse(key: string, name?: string): void {
    errors.push(humanFinding(producer, "unsupported", name === undefined ? [key] : [key, name],
      "the shared subdivision layout", "A cage uses fixed anatomical port and ring counts.", name));
  }
  if (chord !== undefined) refuse("chord");
  for (const key of ["grid", "chords"] as const) {
    const overrides = construction[key];
    if (overrides === undefined) continue;
    const names = Object.keys(overrides);
    if (!names.length) refuse(key);
    for (const name of names) refuse(key, name);
  }
  return errors;
}
