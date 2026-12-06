import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { muleEquineEarProfiles } from "../equine-animation-data/muleEquineEarProfiles";
import { HORSE_BODY } from "./HORSE_BODY";
import { HORSE_PROFILE } from "./HORSE_PROFILE";
import { MULE_RECIPE_ARCHETYPE } from "./MULE_RECIPE_ARCHETYPE";
import { MULE_RECIPE_BANDS } from "./MULE_RECIPE_BANDS";
import { profileMuleRecipe } from "./profileMuleRecipe";

describe("profileMuleRecipe", (): void => {
  const figures = { withersHeight: 1.4, girth: 1.65, mass: 380 };

  test("names each tack for the mule and keeps the read figures, girth and mass", (): void => {
    const profile = profileMuleRecipe(figures);
    assert.equal(profile.archetype, MULE_RECIPE_ARCHETYPE);
    assert.deepEqual(profile.names, { saddle: "saddle mule", harness: "driving mule", both: "postilion mule", pack: "pack mule" });
    assert.equal(profile.bands, MULE_RECIPE_BANDS);
    assert.equal(profile.figures, figures);
    assert.equal(profile.girth(1.2), 1.65);
    assert.equal(profile.mass, 380);
  });

  test("rides the horse's gaits and body with the sex's ears, a female by default", (): void => {
    const female = profileMuleRecipe(figures);
    const male = profileMuleRecipe(figures, "male");
    assert.equal(female.table, HORSE_PROFILE.table);
    assert.equal(female.body.lengths, HORSE_BODY.lengths);
    assert.equal(female.body.head.poll, HORSE_BODY.head.poll);
    assert.deepEqual(female.body.head.ears, muleEquineEarProfiles("female"));
    assert.deepEqual(male.body.head.ears, muleEquineEarProfiles("male"));
  });
});
