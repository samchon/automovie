import type { IAutoMovieModel, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { openPartFixture } from "../archetypes/openPartFixture";
import { requireArchetypeFixture } from "../archetypes/requireArchetypeFixture";

/** Check the materials used by actual parts. A spare entry in the palette cannot satisfy the test. */
export function assertPartColorChange(make: (color: string) => IAutoMoviePartAssembly): void {
  const blue = make("#164582");
  const gold = make("#bf8324");
  const fixture = openPartFixture({
    blue, gold, blueHigh: { part: blue, detail: "high" }, goldHigh: { part: gold, detail: "high" },
  });
  try {
    const colors = (id: string) => {
      const scene: IAutoMovieModel = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
      const palette = new Map(scene.materials.map((m) => [m.id, m.baseColor.hex]));
      return scene.parts.map((part) => ({
        id: part.id, hex: part.material === null ? null : palette.get(part.material),
      }));
    };
    for (const suffix of ["", "High"]) {
      const before = colors("blue" + suffix);
      const after = colors("gold" + suffix);
      assert.ok(before.some(({ hex }) => hex === "#164582"), "the selected finish reaches a drawn part");
      assert.deepEqual(after, before.map(({ id, hex }) => ({ id, hex: hex === "#164582" ? "#bf8324" : hex })));
      assert.deepEqual(fixture.extent("blue" + suffix), fixture.extent("gold" + suffix));
      assert.deepEqual(fixture.weigh("blue" + suffix), fixture.weigh("gold" + suffix));
    }
  } finally {
    fixture.close();
  }
}
