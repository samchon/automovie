import type { IAutoMovieModel, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPartFixture } from "./IPartFixture";
import { measureDrawnExtent } from "./measureDrawnExtent";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Check physical bounds and both visible drawings independently. */
export function assertDrawnExtent(
  fixture: IPartFixture,
  low: string,
  high: string,
  label: string = low,
  report?: string[],
): {
  readonly plain: IAutoMovieModelProducts.IExtent;
  readonly drawn: IAutoMovieModelProducts.IExtent;
  readonly appearance: IAutoMovieModel;
} {
  const plain = fixture.extent(low);
  assert.deepEqual(fixture.extent(high), plain, `${label}: physical extent`);
  const all: string[] = report ?? [];
  const check = (id: string) => {
    const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
    const { drawn, misses } = measureDrawnExtent(plain, appearance);
    assert.ok(drawn !== null, `${label} (${id}): ${misses.join("; ")}`);
    for (const miss of misses) all.push(`${label} (${id}): ${miss}`);
    return { appearance, drawn };
  };
  check(low);
  const { appearance, drawn } = check(high);
  if (report === undefined) assert.equal(all.length, 0, all.join("\n"));
  return { plain, drawn, appearance };
}
