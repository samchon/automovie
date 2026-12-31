import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeInsect } from "./AutoMovieArchetypeInsect";

test("Insect selects detailed surfaces without changing physical parts", () => {
  const insect = AutoMovieArchetypeInsect.part();
  assertPartDualDetail({ insect });
  assertPartDetail(insect, {
    ports: ["base"],
    state: { leftWing: -45, rightWing: 90 },
    label: "Insect",
  });
});

test("Insect build path preserves multiple extruded wing pairs on independent hinges", () => {
  const [wing] = AutoMovieArchetypeInsect.BUILD.wings;
  const [fore, hind] = wing!.blades;
  const built = AutoMovieArchetypeInsect.part({
    length: 0.07,
    massKg: 0.001,
    build: {
      wings: [
        { ...wing!, id: "ForeWing", blades: [fore!], back: 20 },
        { ...wing!, id: "HindWing", root: [0.08, 0.44, 0.02], blades: [hind!], back: 20 },
      ],
    },
  });
  assert.equal(built.totalKg, 0.001);
  assert.equal(built.joins.leftForeWing?.type, "hinge");
  assert.equal(built.joins.leftHindWing?.type, "hinge");
  assert.ok(built.uses[`left${fore!.id}`] !== undefined);
  assert.ok(built.uses[`left${hind!.id}`] !== undefined);
});
