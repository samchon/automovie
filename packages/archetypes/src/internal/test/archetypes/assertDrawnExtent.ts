import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModel, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPartFixture } from "./IPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Check the physical bounds and the visible high drawing independently. */
export function assertDrawnExtent(
  fixture: IPartFixture,
  low: string,
  high: string,
  label: string = low,
): {
  readonly plain: IAutoMovieModelProducts.IExtent;
  readonly drawn: IAutoMovieModelProducts.IExtent;
  readonly appearance: IAutoMovieModel;
} {
  const plain = fixture.extent(low);
  assert.deepEqual(fixture.extent(high), plain, `${label}: physical extent`);
  const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance(high));
  const hidden = new Set(appearance.materials.filter((m) => m.opacity === 0).map((m) => m.id));
  const visible = appearance.parts.filter((p) => p.material === null || !hidden.has(p.material));
  assert.ok(visible.length, `${label} has no visible high drawing`);
  const drawn = AutoMovieGeometryModel.restExtent(visible);
  for (const axis of ["x", "y", "z"] as const) {
    const reach = 0.03 * (plain.max[axis] - plain.min[axis]);
    for (const end of ["min", "max"] as const) {
      const missed = Math.abs(drawn[end][axis] - plain[end][axis]);
      assert.ok(missed <= reach, `${label} is drawn ${missed} m off at its ${end} ${axis}`);
    }
  }
  return { plain, drawn, appearance };
}
