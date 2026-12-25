import { HORSE_LENGTHS } from "../../internal/quadruped-anatomy/HORSE_LENGTHS";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";
import { AutoMovieArchetypeDonkey } from "../../models/animals/domestic/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "../../models/animals/domestic/AutoMovieArchetypeMule";
import { AutoMovieArchetypePony } from "../../models/animals/equid/AutoMovieArchetypePony";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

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
  test(`${name} retains the five indexed bones and independent distal and trunk measurements`, () => {
    const { body, withersHeight } = input;
    const lengths = {
      fore: [1 / index.humerus, 1 / index.radius, 1 / index.metacarpal, body.lengths.fore![3]],
      hind: [1 / index.femur, 1 / index.tibia, body.lengths.hind![2], body.lengths.hind![3]],
      trunk: body.lengths.trunk,
    } as const;
    for (const seed of [1, 2, 3, 4, 5]) {
      const publication = requireArchetypeFixture(compiler.model.compile(
        family.create({ ...input, body: { ...body, lengths } }, seed),
      ));
      const { model } = publication;
      for (const [id, expected] of [
        ["leftForeHumerus", withersHeight / index.humerus],
        ["leftForeRadius", withersHeight / index.radius],
        ["leftForeCannon", withersHeight / index.metacarpal],
        ["leftHindFemur", withersHeight / index.femur],
        ["leftHindTibia", withersHeight / index.tibia],
        ["leftForePastern", withersHeight * 0.114],
        ["leftHindCannon", withersHeight * 0.227],
        ["leftHindPastern", withersHeight * 0.113],
      ] as const) {
        const geometry = model.parts.find((part) => part.id === id)?.geometry;
        assert.ok(geometry?.type === "primitive" && "height" in geometry.shape, id);
        assert.ok(Math.abs(geometry.shape.height - expected) < 1e-6, id);
      }
      const joints = new Map(
        requireArchetypeFixture(compiler.model.product(publication, { type: "joints" }))
          .map((entry) => [entry.id, entry] as const),
      );
      const worldFrame = (id: string): IAutoMovieTransform => {
        const entry = joints.get(id)!;
        return entry.parent === null
          ? entry.rest
          : AutoMovieGeometryTransform.compose(worldFrame(entry.parent), entry.rest);
      };
      const span = worldFrame("leftForeHumerus").translation.z - worldFrame("leftHindFemur").translation.z;
      assert.ok(Math.abs(span - withersHeight * HORSE_LENGTHS.trunk) < 1e-6);
    }
  });
}

test("a mule keeps the paired height, thoracic perimeter and weighed mass", () => {
  for (const row of Object.values(AutoMovieArchetypeMule.MEASURES)) {
    const { model } = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeMule.create({ ...EQUID_INPUTS.mule, ...row }),
    ));
    assert.ok(Math.abs(model.properties!.mass - row.mass) <= 1e-9);
    assert.ok(Math.abs(model.dimensions.girth! - row.girth) <= 1e-9);
    assert.ok(Math.abs(model.dimensions.withersHeight! - row.withersHeight) <= 1e-9);
  }
});
