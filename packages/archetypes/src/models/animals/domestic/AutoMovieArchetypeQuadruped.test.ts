import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeFoal } from "../equid/AutoMovieArchetypeFoal";
import { AutoMovieArchetypeHorse } from "../equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../equid/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeCat } from "./AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "./AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "./AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";

const OWN = {
  horse: () => AutoMovieArchetypeHorse.part(),
  pony: () => AutoMovieArchetypePony.part(),
  donkey: () => AutoMovieArchetypeDonkey.part(),
  mule: () => AutoMovieArchetypeMule.part(),
  dog: () => AutoMovieArchetypeDog.part(),
  cat: () => AutoMovieArchetypeCat.part(),
  ox: () => AutoMovieArchetypeOx.part(),
  camel: () => AutoMovieArchetypeCamel.part(),
  deer: () => AutoMovieArchetypeDeer.part(),
};

for (const kind of ["horse", "dog", "cat", "camel"] as const)
  test(`keeps physical invariants and joint travel under the detailed ${kind} part`, () => {
    const animal = AutoMovieArchetypeQuadruped.part({ kind });
    assertPartDualDetail({ [kind]: animal });
    assertPartDetail(animal, {
      ports: ["poll"],
      state: { head: -20, neck: 15 },
      label: kind,
    });
  });

test("carries dual detail and ear/head pose invariance on a foal part", () => {
  const foal = AutoMovieArchetypeFoal.part();
  assertPartDualDetail({ foal });
  assertPartDetail(foal, {
    ports: ["poll"],
    state: { head: -30 },
    label: "Foal(-30)",
  });
  assertPartDetail(foal, {
    ports: ["poll"],
    state: { head: 15 },
    label: "Foal(+15)",
  });
});

test("declares each kind as that kind's own family does", (): void => {
  for (const kind of AutoMovieArchetypeQuadruped.KINDS) {
    const chosen = AutoMovieArchetypeQuadruped.part({ kind });
    assert.deepEqual(chosen, OWN[kind]());
  }
});
