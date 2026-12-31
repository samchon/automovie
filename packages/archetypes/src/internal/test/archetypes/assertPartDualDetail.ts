import type { IAutoMovieModelPart, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

import { assertDetailSurface } from "./assertDetailSurface";
import { assertHighDetailKeeps } from "./assertHighDetailKeeps";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/**
 * Verify both detail modes of each declared part:
 * - mass, center of mass, ports, sites and extent match across `low` and `high`, with no grey piece;
 * - every part not listed in `plain` changes at least one drawn surface in `high`, and every
 *   changed mesh is a closed surface with outward normals and positive volume.
 *
 * @param absent The public ports that the inputs of each part leave out, by its name.
 */
export function assertPartDualDetail(
  parts: Readonly<Record<string, IAutoMoviePartAssembly>>,
  plain: ReadonlySet<string> = new Set(),
  absent: Readonly<Record<string, readonly string[]>> = {},
): void {
  assertHighDetailKeeps(parts, (fixture, name, appearance) => {
    const lowParts = requireArchetypeFixture(fixture.compiler.parts.appearance(name)).parts;
    const highParts = appearance.parts;
    assert.equal(highParts.length, lowParts.length, `${name} part count`);
    let changed: boolean = false;
    for (let i: number = 0; i < highParts.length; ++i) {
      const highPart: IAutoMovieModelPart = highParts[i]!;
      const lowPart: IAutoMovieModelPart = lowParts[i]!;
      if (isDeepStrictEqual(highPart.geometry, lowPart.geometry)) continue;
      changed = true;
      assert.equal(highPart.geometry.type, "mesh", `${name} ${highPart.id}`);
      if (highPart.geometry.type === "mesh")
        assertDetailSurface(highPart.geometry.mesh, `${name} ${highPart.id}`, true);
    }
    if (plain.has(name)) {
      assert.equal(changed, false, `${name} declared no high-detail form`);
    } else {
      assert.equal(changed, true, `${name} must change surface in high detail`);
    }
  }, absent);
}
