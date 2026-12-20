import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";

const LOCATION = {
  file: "src/models/architecture/interior/AutoMovieArchetypeRefrigerator.test.ts",
  line: 9,
  column: 1,
} as const;

// A millimetre, the tolerance for a part following its articulation.
const MM: number = 1e-3;

function near(got: number, wanted: number, label: string): void {
  assert.ok(
    Math.abs(got - wanted) <= MM,
    `${label}: ${got}, ${wanted} expected`,
  );
}

test("swings the fridge door on its +X hinge with its handle, the freezer door staying shut", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeRefrigerator.create({ location: LOCATION }, 6),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent", "pose"],
      sites: [],
    }),
  );
  const half: number = archetypeExtent(reader, "x").high;
  const door = publication.model.affordances.find(
    ({ id }) => id === "fridgeDoor",
  );
  assert.ok(door !== undefined);
  const face: number = door.frame.translation.z;
  const state = { fridgeDoor: [90] };
  const opened = requireArchetypeFixture(
    reader.read({ type: "pose", state }),
  );
  near(
    archetypeExtent(reader, "x", ["fridgeDoor-leaf"], state).high,
    half,
    "the hinge edge stays on the +X side",
  );
  const leaf: number =
    archetypeExtent(reader, "z", ["fridgeDoor-leaf"], state).high - face;
  const handle = opened.affordances.find(({ id }) => id === "fridgeHandle");
  assert.ok(handle !== undefined);
  assert.ok(
    handle.frame.translation.z - face > leaf / 2,
    "the handle swings out with the door's far edge",
  );
  near(
    archetypeExtent(reader, "z", ["freezerDoor-leaf"], state).high,
    face,
    "the freezer door stays shut",
  );
});
