import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { INSTRUMENT_INPUTS } from "../../executable/cases/internal/INSTRUMENT_INPUTS";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeGuitar } from "./AutoMovieArchetypeGuitar";

test("both stringings put every string stop on its line at the midpoint of each fret interval", (): void => {
  const { strings, frets } = AutoMovieArchetypeGuitar.BUILD;
  for (const handed of ["right", "left"] as const) {
    const declaration = AutoMovieArchetypeGuitar.create({ ...INSTRUMENT_INPUTS.guitar, handed }, 7);
    const { model, reader } = prepareArchetype(declaration, { tables: ["pose"] });
    const pose = requireArchetypeFixture(reader.read({ type: "pose", state: {} }));
    const sites = new Map(pose.affordances.map(({ id, frame }) => [id, frame.translation]));
    const { scale, guitarNeckReach, nut, saddle } = model.dimensions;
    assert.ok(scale && guitarNeckReach && nut && saddle);
    for (let n = 1; n <= frets; ++n) {
      const fraction = 1 - (AutoMovieGeometryMath.pow(2, -(n - 1) / 12) +
        AutoMovieGeometryMath.pow(2, -n / 12)) / 2;
      const x = guitarNeckReach - fraction * scale;
      const span = (1 - fraction) * strings.span * nut + fraction * saddle;
      const centre = sites.get(`fret${n}`)!;
      assert.ok(Math.abs(centre.x - x) <= 1e-6);
      assert.ok(Math.abs(centre.z) <= 1e-12);
      for (let i = 1; i <= 6; ++i) {
        const at = sites.get(`string${i}Fret${n}`)!;
        const share = (handed === "right" ? 1 : -1) * (0.5 - (i - 1) / 5);
        assert.ok(Math.abs(at.x - centre.x) <= 1e-12);
        assert.ok(Math.abs(at.z - share * span) <= 1e-6);
      }
    }
  }
});

test("the shaped neck reaches the nut and keeps the fret and peg frames", () => {
  const params = { ...INSTRUMENT_INPUTS.guitar, neckThickness: 0.026, head: 0.21, guitarNeckReach: 0.35 } as const;
  const low = AutoMovieArchetypeGuitar.create({ ...params, detail: "low" }, 13);
  assert.deepEqual(low, AutoMovieArchetypeGuitar.create(params, 13));
  const high = AutoMovieArchetypeGuitar.create({ ...params, detail: "high" }, 13);
  const { detailed } = assertArchetypeDetail(low, high, [{ string1Peg: [90], string6Peg: [-180] }]);
  const geometry = detailed.find(({ id }) => id === "neck")!.geometry;
  assert.ok(geometry.type === "mesh");
  const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 1);
  assert.ok(Math.abs(Math.max(...values) - Math.min(...values) - 0.35) <= 1e-12);
});
