import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypePracticeBaton } from "./AutoMovieArchetypePracticeBaton";

for (const [model, length, hold, diameter] of [
  ["mp24", 0.6096, 0.1, 0.03],
  ["mp26", 0.6604, 0.14, 0.034],
] as const)
  test(`the ${model} practice baton has twelve raised rings within the saved hand span`, () => {
    const detail = assertDetailSelection((options) => AutoMovieArchetypePracticeBaton.create({
      ...options, model, hold, diameter, sweet: 0.08, mass: 0.45,
    }), "shaft", []);
    const { site } = prepareArchetype(detail.high);
    const radius = diameter / 2;
    assertNear(site("grip").y, hold, "hand centre");
    assertNear(site("face").y, length - 0.08, "face");
    assertNear(site("face").z, radius, "shaft");
    const points = detail.after("shaft");
    assertNear(Math.min(...points.map((p) => p.y)), 0, "butt");
    assertNear(Math.max(...points.map((p) => p.y)), length, "tip");
    const bands = new Map<number, number>();
    for (const { x, y, z } of points) {
      const r = Math.sqrt(x * x + z * z);
      assert.ok(r <= radius + 1e-9);
      if (y > 0.2 * hold + 1e-9 && y < 1.8 * hold - 1e-9)
        bands.set(y, Math.max(bands.get(y) ?? 0, r));
    }
    const rings = [...bands].sort(([a], [b]) => a - b);
    assert.equal(rings.length, 48);
    for (let i = 0; i < 12; ++i) {
      const pitch = 1.6 * hold / 12;
      const start = 0.2 * hold + i * pitch;
      for (const [index, [y, r]] of rings.slice(4 * i, 4 * i + 4).entries()) {
        assert.ok(y > start && y < start + pitch);
        assertNear(r, radius * (index < 2 ? 0.88 : 0.97), `ring ${i}`);
      }
    }
  });

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("baton-part", root)));
  const make = (params?: AutoMovieArchetypePracticeBaton.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypePracticeBaton.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("baton-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ model: "mp26" }),
      () => make({ model: "specimen", length: 0.7, kg: 0.55 }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
