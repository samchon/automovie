import type { IAutoMovieModel, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import type { IPartFixture } from "./IPartFixture";
import { assertDrawnExtent } from "./assertDrawnExtent";
import { openPartFixture } from "./openPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";
import { tallyPartColors } from "./tallyPartColors";

/**
 * Draw each part plain and in high detail: its weight and places are the same, it is drawn as
 * large to within 3 percent of its size, and every plain piece states its color.
 */
export function assertHighDetailKeeps(
  parts: Readonly<Record<string, IAutoMoviePartAssembly>>,
  inspect?: (fixture: IPartFixture, name: string, appearance: IAutoMovieModel) => void,
): void {
  const entries = Object.entries(parts);
  const fixture: IPartFixture = openPartFixture(
    Object.fromEntries(
      entries.flatMap(([name, part]) => [
        [name, A.use(part)],
        [`${name}/high`, A.use(part, { detail: "high" })],
      ]),
    ),
  );
  try {
    const misses: string[] = [];
    for (const [name, part] of entries) {
      assert.deepEqual(fixture.weigh(`${name}/high`), fixture.weigh(name), name);
      const sites = fixture.sites(name);
      assert.deepEqual(fixture.sites(`${name}/high`), sites, `${name} sites`);
      // Only a choice of the part may leave out a place that it declares.
      const chooses = Object.values(part.uses).some(({ draw }) => draw?.choices !== undefined);
      const ports = Object.entries(part.ports ?? {}).flatMap(([port, ref]) => {
        if (!("each" in ref) || ref.each !== "copy")
          return chooses && Object.hasOwn(part.sites ?? {}, port) && !sites.includes(port) ? [] : [port];
        const copies = sites.filter((site) => site.startsWith(port));
        assert.ok(copies.length, `${name} lacks copies of ${port}`);
        return copies;
      });
      const places = (id: string) => {
        const reader = requireArchetypeFixture(fixture.compiler.parts.prepare(id, { ports, controls: [] }));
        try {
          return requireArchetypeFixture(reader.pose({})).ports;
        } finally {
          reader.close();
        }
      };
      if (ports.length) assert.deepEqual(places(`${name}/high`), places(name), `${name} ports`);
      const { appearance } = assertDrawnExtent(fixture, name, `${name}/high`, name, misses);
      assert.equal(tallyPartColors(fixture, name).none, undefined, `${name} has a grey piece`);
      inspect?.(fixture, name, appearance);
    }
    assert.equal(misses.length, 0, misses.join("\n"));
  } finally {
    fixture.close();
  }
}
