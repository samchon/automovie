import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";

test("a stirrup's tread follows its leather's drop one for one", (): void => {
  const { saddle } = EQUID_INPUTS.equipment;
  const horse = EQUID_INPUTS.horse;
  const part = (stirrupDrop: number) =>
    AutoMovieArchetypeHorse.part({
      withersHeight: horse.withersHeight,
      girth: horse.girth,
      massKg: horse.mass,
      tack: { ...saddle, saddle: { ...saddle.saddle, stirrupDrop } },
    });
  const fixture = openPartFixture({ short: part(0.55), long: part(0.75) });
  try {
    assertNear(
      fixture.port("short", "leftStirrup").at[1] - fixture.port("long", "leftStirrup").at[1],
      0.2,
      "stirrup drop delta",
    );
  } finally {
    fixture.close();
  }
});
