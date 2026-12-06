import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
import { HORSE_LENGTHS } from "../quadruped-anatomy/HORSE_LENGTHS";
import { HORSE_PROFILE } from "../quadruped-anatomy/HORSE_PROFILE";
import { FOAL_GIRTH_RATIO } from "./FOAL_GIRTH_RATIO";
import { HORSE_BANDS } from "./HORSE_BANDS";
import { profileFoalArchetype } from "./profileFoalArchetype";

describe("profileFoalArchetype", (): void => {
  const growth = { withers: 0.6, distal: 0.9, trunk: 0.5 };
  const profile = profileFoalArchetype(0.96, growth);

  test("names every tack a foal and figures its girth from its height", (): void => {
    assert.equal(profile.archetype, HORSE_PROFILE.archetype);
    assert.deepEqual(profile.names, { saddle: "foal", harness: "foal", both: "foal", pack: "foal" });
    assert.deepEqual(profile.figures, { withersHeight: 0.96, girth: 0.96 * FOAL_GIRTH_RATIO });
    assert.equal(profile.girth(1.5), 0.96 * FOAL_GIRTH_RATIO);
    assert.equal(profile.table, HORSE_PROFILE.table);
  });

  test("keeps the horse's tack bands and leaves the height band free", (): void => {
    assert.deepEqual(profile.bands, {
      stirrupDrop: HORSE_BANDS.stirrupDrop,
      stirrupWidth: HORSE_BANDS.stirrupWidth,
      tempo: HORSE_BANDS.tempo,
      breechingDrop: HORSE_BANDS.breechingDrop,
    });
  });

  test("lengthens the distal bones and shortens the trunk by their growth over the height's", (): void => {
    const distal: number = growth.distal / growth.withers;
    assert.equal(profile.body.head, HORSE_BODY.head);
    assert.deepEqual(profile.body.lengths.fore, [HORSE_LENGTHS.fore[0], HORSE_LENGTHS.fore[1], HORSE_LENGTHS.fore[2] * distal, HORSE_LENGTHS.fore[3] * distal]);
    assert.deepEqual(profile.body.lengths.hind, [HORSE_LENGTHS.hind[0], HORSE_LENGTHS.hind[1], HORSE_LENGTHS.hind[2] * distal, HORSE_LENGTHS.hind[3] * distal]);
    assert.equal(profile.body.lengths.trunk, (HORSE_LENGTHS.trunk * growth.trunk) / growth.withers);
  });

  test("keeps the horse's proportions at the grown horse's growth", (): void => {
    const grown = profileFoalArchetype(1.6, { withers: 1, distal: 1, trunk: 1 });
    assert.deepEqual(grown.body.lengths.fore, HORSE_LENGTHS.fore);
    assert.deepEqual(grown.body.lengths.hind, HORSE_LENGTHS.hind);
    assert.equal(grown.body.lengths.trunk, HORSE_LENGTHS.trunk);
  });
});
