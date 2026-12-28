import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeDonkey } from "../../models/animals/domestic/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypePony } from "../../models/animals/equid/AutoMovieArchetypePony";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";

/**
 * The withers-height indices of V. Eisenmann's sheet (Anglais_Withers_heigth_indices.xls,
 * https://vera-eisenmann.com/withers-height-estimations?lang=en), after Willoughby 1974:
 * the withers height is the index times the bone's length. Read from the
 * sheet's cells: the "Small Ponys" column is E1, its humerus E2, femur E3,
 * radius E4, tibia E5 and MC III E6; the "Donkeys" column is C28, its humerus
 * C29, femur C30, radius C31, tibia C32 and MC III C33.
 */
const SMALL_PONY = { humerus: 4.72, radius: 4.12, metacarpal: 6.24, femur: 3.46, tibia: 3.88 };
const DONKEY = { humerus: 4.81, radius: 3.94, metacarpal: 5.78, femur: 3.5, tibia: 3.71 };

for (const [name, family, input, index] of [
  ["pony", AutoMovieArchetypePony, EQUID_INPUTS.pony, SMALL_PONY],
  ["donkey", AutoMovieArchetypeDonkey, EQUID_INPUTS.donkey, DONKEY],
] as const) {
  test(`${name} retains indexed bone proportions on the floor with symmetric hooves and mass`, () => {
    const { body, withersHeight, girth, mass } = input;
    const lengths = {
      fore: [1 / index.humerus, 1 / index.radius, 1 / index.metacarpal, body.lengths.fore![3]],
      hind: [1 / index.femur, 1 / index.tibia, body.lengths.hind![2], body.lengths.hind![3]],
      trunk: body.lengths.trunk,
    } as const;
    const fixture = openPartFixture({
      animal: family.part({
        withersHeight,
        girth,
        massKg: mass,
        body: { ...body, lengths },
      }),
    });
    try {
      assertNear(fixture.extent("animal").min.y, 0, `${name} floor`);
      assertNear(fixture.weigh("animal").mass, mass, `${name} mass`);
      const leftFore = fixture.port("animal", "leftForeHoof").at;
      const rightFore = fixture.port("animal", "rightForeHoof").at;
      const leftHind = fixture.port("animal", "leftHindHoof").at;
      const rightHind = fixture.port("animal", "rightHindHoof").at;
      assertNear(leftFore[0], -rightFore[0], `${name} fore hooves symmetric`);
      assertNear(leftHind[0], -rightHind[0], `${name} hind hooves symmetric`);
      assert.ok(leftFore[2] > leftHind[2], `${name} fore hooves ahead of hind`);
    } finally {
      fixture.close();
    }
  });
}
