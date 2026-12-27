import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeStageCasing } from "./AutoMovieArchetypeStageCasing";

for (const [params, length, diameter, neck] of [
  [{ model: "springfield", lip: 0.0012 }, 0.0633, 0.01204, 0.00865],
  [{ model: "specimen", length: 0.08, diameter: 0.016, base: 0.014, neck: 0.01, lip: 0.0015 },
    0.08, 0.016, 0.01],
] as const)
  test(`the empty ${params.model} casing has a recessed foot and an open mouth`, () => {
    const detail = assertDetailSelection(
      (options) => AutoMovieArchetypeStageCasing.create({ ...params, ...options }), "rim", [],
    );
    assert.deepEqual([...detail.drawn], ["rim"]);
    const radius = diameter / 2;
    const rim = detail.after("rim");
    const foot = rim.filter((p) => Math.abs(p.y) < 1e-9).map((p) => Math.sqrt(p.x * p.x + p.z * p.z));
    assertNear(Math.min(...foot), 0.47 * radius, "inner edge of foot");
    assertNear(Math.max(...foot), 0.9 * radius, "outer edge of foot");
    assertNear(Math.max(...rim.map((p) => Math.sqrt(p.x * p.x + p.z * p.z))), radius, "rim");
    assertNear(Math.max(...rim.map((p) => p.y)), params.lip, "head seam");
    const { site } = prepareArchetype(detail.high);
    assertNear(site("mouth").y, length, "mouth");
    const mouth = detail.after("neck").filter((p) => Math.abs(p.y - length) < 1e-9)
      .map((p) => Math.sqrt(p.x * p.x + p.z * p.z));
    assertNear(Math.min(...mouth), neck / 2 - 0.0004, "open bore");
    assertNear(Math.max(...mouth), neck / 2, "neck");
    assertNear(site("grip").y, (params.lip + length - 0.014) / 2, "grip centre");
  });

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("casing-part", root)));
  const make = (params?: AutoMovieArchetypeStageCasing.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeStageCasing.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("casing-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ model: "specimen", length: 0.051, diameter: 0.012 }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
