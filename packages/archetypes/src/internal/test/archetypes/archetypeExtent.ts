import type { IAutoMovieModelReader } from "@automovie/interface";

import { requireArchetypeFixture } from "../../seeded-parameters/requireArchetypeFixture";

/**
 * Read collider support only. The compiler reports a named part without
 * collision geometry and skips drawing-only parts in a whole-body request.
 */
export function archetypeExtent(
  reader: IAutoMovieModelReader,
  axis: "x" | "y" | "z",
  parts?: readonly string[],
  state: IAutoMovieModelReader.IState = {},
): { low: number; high: number; size: number } {
  const { min, max } = requireArchetypeFixture(reader.read({
    type: "extent",
    geometry: "solids",
    state,
    parts: parts ?? null,
    along: { x: 0, y: 0, z: 0, [axis]: 1 },
  }));
  return { low: min, high: max, size: max - min };
}
