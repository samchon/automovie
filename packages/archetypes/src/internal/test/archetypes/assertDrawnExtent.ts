import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModel, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPartFixture } from "./IPartFixture";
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
  const misses: string[] = report ?? [];
  const original = requireArchetypeFixture(fixture.compiler.parts.appearance(low));
  const check = (id: string, appearance: IAutoMovieModel) => {
    const hidden = new Set(appearance.materials.filter((m) => m.opacity === 0).map((m) => m.id));
    const visible = appearance.parts.filter((p) => p.material === null || !hidden.has(p.material));
    assert.ok(visible.length, `${label} has no visible drawing at ${id}`);
    const drawn = AutoMovieGeometryModel.restExtent(visible);
    for (const axis of ["x", "y", "z"] as const) {
      const reach = 0.03 * (plain.max[axis] - plain.min[axis]);
      for (const end of ["min", "max"] as const) {
        const missed = Math.abs(drawn[end][axis] - plain[end][axis]);
        if (missed <= reach) continue;
        const witness = (parts: IAutoMovieModel["parts"], edge: number) =>
          parts.find((p) => AutoMovieGeometryModel.restExtent([p])[end][axis] === edge)?.id;
        misses.push(
          `${label} (${id}) is drawn ${missed} m off at its ${end} ${axis}: ` +
          `${witness(original.parts, plain[end][axis])} ${plain[end][axis]} to ` +
          `${witness(visible, drawn[end][axis])} ${drawn[end][axis]} (limit ${reach})`,
        );
      }
    }
    return { appearance, drawn };
  };
  check(low, original);
  const { appearance, drawn } = check(high, requireArchetypeFixture(fixture.compiler.parts.appearance(high)));
  if (report === undefined) assert.equal(misses.length, 0, misses.join("\n"));
  return { plain, drawn, appearance };
}
