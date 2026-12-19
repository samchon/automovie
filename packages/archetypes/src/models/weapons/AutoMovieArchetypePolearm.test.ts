import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../../internal/test/archetypes/archetypeDrawOnce";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePolearm } from "./AutoMovieArchetypePolearm";

test("brings a lance's tip to the Pattern 1894's overall 2.76 m whatever head it draws", (): void => {
  for (const seed of [0, 1, 2, 3])
    assert.ok(Math.abs(requireArchetypeFixture(AutoMovieArchetypePolearm.create({ kind: "lance" }, seed)).affordance("tip").frame.translation.y - 2.76) <= 1e-15, `${seed}`);
});

test("grips a lance behind its centre of mass, so its steel head carries the point ahead of the couching hand", (): void => {
  const lance = requireArchetypeFixture(AutoMovieArchetypePolearm.create({ kind: "lance" }));
  assert.ok(lance.affordance("grip").frame.translation.y < lance.properties.centerOfMass.y);
});

test("draws a staff and a spear inside their cited lengths over 200 seeds", (): void => {
  const polearm = archetypeDrawOnce((kind: "staff" | "spear", seed: number) => requireArchetypeFixture(AutoMovieArchetypePolearm.create({ kind }, seed)));
  const length = (kind: "staff" | "spear", parts?: string[]) => (seed: number): number => archetypeExtent(polearm(kind, seed), "y", parts).size;
  assert.deepEqual(
    archetypeBandSweep([
      { name: "staff length", minimum: 1.8, maximum: 2.7, source: "quarterstaff, 6 to 9 ft", measure: length("staff"), tolerance: 1e-6 },
      { name: "spear shaft", minimum: 2, maximum: 3, source: "Viking Age spears", measure: length("spear", ["shaft"]), tolerance: 1e-6 },
      { name: "spear head", minimum: 0.362, maximum: 0.54, source: "catalogued spearheads", measure: length("spear", ["head"]), tolerance: 1e-6 },
    ]),
    [],
  );
});
