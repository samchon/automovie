import type { IAutoMovieModelPart, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { assertDetailSurface } from "./assertDetailSurface";
import { assertHighDetailKeeps } from "./assertHighDetailKeeps";
import { openPartFixture } from "./openPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/**
 * Verify both detail modes of each declared part:
 * - mass, center of mass, ports, sites and extent match across `low` and `high`, with no grey piece;
 * - every part not listed in `plain` changes at least one drawn surface in `high`, and every
 *   changed mesh is a closed surface with outward normals and positive volume.
 */
export function assertPartDualDetail(
  parts: Readonly<Record<string, IAutoMoviePartAssembly>>,
  plain: ReadonlySet<string> = new Set(),
): void {
  assertHighDetailKeeps(parts);
  const fixture = openPartFixture(
    Object.fromEntries(
      Object.entries(parts).flatMap(([name, part]) => [
        [name, A.use(part)],
        [`${name}/high`, A.use(part, { detail: "high" })],
      ]),
    ),
  );
  try {
    const readScene = (id: string): readonly IAutoMovieModelPart[] =>
      requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id },
          { type: "scene" },
        ),
      ).parts;
    for (const name of Object.keys(parts)) {
      const lowParts: readonly IAutoMovieModelPart[] = readScene(name);
      const highParts: readonly IAutoMovieModelPart[] = readScene(`${name}/high`);
      assert.equal(highParts.length, lowParts.length, `${name} part count`);
      assert.deepEqual(fixture.sites(`${name}/high`), fixture.sites(name), `${name} sites`);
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
    }
  } finally {
    fixture.close();
  }
}
