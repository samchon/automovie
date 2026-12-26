import type { IAutoMovieModelPlace } from "@automovie/interface";
import assert from "node:assert/strict";

/** Require a named site from a compiled model or a prepared pose. */
export function stationerySite(
  model: { readonly affordances: readonly IAutoMovieModelPlace[] },
  name: string,
) {
  const site = model.affordances.find(({ id }) => id === name);
  assert.ok(site, name);
  return site;
}
