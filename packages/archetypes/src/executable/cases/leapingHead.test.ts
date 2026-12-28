import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";

test("the leaping head turns down toward the rider's near leg", () => {
  const horse = EQUID_INPUTS.horse;
  const fixture = openPartFixture({
    horse: AutoMovieArchetypeHorse.part({
      withersHeight: horse.withersHeight,
      girth: horse.girth,
      massKg: horse.mass,
      tack: EQUID_INPUTS.equipment.sidesaddle,
    }),
  });
  try {
    const head = fixture.port("horse", "leapingHead");
    assert.ok(head.at[0] > 0, "leapingHead on near side");
    assert.ok(head.out[1] < -0.8, `faces ${head.out[1]} upward`);
  } finally {
    fixture.close();
  }
});
