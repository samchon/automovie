import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePackLoad } from "../../models/animals/equid/AutoMovieArchetypePackLoad";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";

const { pack: pad } = EQUID_INPUTS.equipment.pack;
const horse = EQUID_INPUTS.horse;

test("paired pack loads fit both sides, weigh accurately, and pack sites appear only under a pack saddle", () => {
  const fixture = openPartFixture({
    packedHorse: AutoMovieArchetypeHorse.part({
      withersHeight: horse.withersHeight,
      girth: horse.girth,
      massKg: horse.mass,
      tack: { pack: pad },
    }),
    saddledHorse: AutoMovieArchetypeHorse.part({
      withersHeight: horse.withersHeight,
      girth: horse.girth,
      massKg: horse.mass,
      tack: EQUID_INPUTS.equipment.saddle,
    }),
    pair: AutoMovieArchetypePackLoad.part({
      length: pad.along,
      height: pad.across / 2,
      thickness: 0.2,
      leftKg: 30,
      rightKg: 30,
    }),
    single: AutoMovieArchetypePackLoad.part({
      length: pad.along,
      height: pad.across / 2,
      thickness: 0.2,
      leftKg: 30,
      rightKg: null,
    }),
  });
  try {
    const left = fixture.port("packedHorse", "leftLoad").at;
    const right = fixture.port("packedHorse", "rightLoad").at;
    assert.ok(left[0] > 0 && right[0] < 0, "loads on opposite sides");
    assertNear(left[0], -right[0], "loads mirrored in X");
    assertNear(left[1], right[1], "loads level in Y");

    const saddledSites = fixture.sites("saddledHorse");
    assert.ok(!saddledSites.includes("leftLoad"), "no leftLoad on riding saddle");
    assert.ok(!saddledSites.includes("rightLoad"), "no rightLoad on riding saddle");

    assertNear(fixture.weigh("pair").mass, 60, "paired mass");
    assertNear(fixture.weigh("single").mass, 30, "single side mass");
    const pairExtent = fixture.extent("pair");
    assertNear(pairExtent.max.y - pairExtent.min.y, pad.across / 2, "load height");
    assertNear(pairExtent.max.z - pairExtent.min.z, pad.along, "load length");
  } finally {
    fixture.close();
  }
});
