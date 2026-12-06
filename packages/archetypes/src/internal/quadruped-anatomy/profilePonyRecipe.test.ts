import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypePony } from "../../animals/AutoMovieArchetypePony";
import { EQUINE_SEGMENTS_BREEDS } from "../equine-body-placement/EQUINE_SEGMENTS_BREEDS";
import { lengthsEquineSegments } from "../equine-body-placement/lengthsEquineSegments";
import { HORSE_BODY } from "./HORSE_BODY";
import { HORSE_PROFILE } from "./HORSE_PROFILE";
import { PONY_RECIPE_ARCHETYPE } from "./PONY_RECIPE_ARCHETYPE";
import { PONY_RECIPE_BANDS } from "./PONY_RECIPE_BANDS";
import { profilePonyRecipe } from "./profilePonyRecipe";

describe("profilePonyRecipe", (): void => {
  const figures = { withersHeight: 1.1, girth: 1.4 };

  test("names each tack for the pony and keeps the pony's bands and figures", (): void => {
    const profile = profilePonyRecipe("shetland", figures);
    assert.equal(profile.archetype, PONY_RECIPE_ARCHETYPE);
    assert.deepEqual(profile.names, { saddle: "saddle pony", harness: "driving pony", both: "postilion pony", pack: "pack pony" });
    assert.equal(profile.bands, PONY_RECIPE_BANDS);
    assert.equal(profile.figures, figures);
    // The read girth holds at any height.
    assert.equal(profile.girth(0.9), 1.4);
    assert.equal(profile.girth(1.3), 1.4);
  });

  test("rides the horse's gaits on the horse's body with the breed's segment lengths", (): void => {
    const breeds: AutoMovieArchetypePony.Breed[] = ["shetland", "welshMountain", "welshPony"];
    for (const breed of breeds) {
      const profile = profilePonyRecipe(breed, figures);
      assert.equal(profile.table, HORSE_PROFILE.table);
      assert.equal(profile.body.head, HORSE_BODY.head);
      assert.deepEqual(profile.body.lengths, lengthsEquineSegments(EQUINE_SEGMENTS_BREEDS[breed]));
    }
  });
});
