import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HORSE_PROFILE } from "../quadruped-anatomy/HORSE_PROFILE";
import { shapeEquineGaitedProfileArchetype } from "./shapeEquineGaitedProfileArchetype";

describe("shapeEquineGaitedProfileArchetype", (): void => {
  test("keeps horse body and girth laws while narrowing withers height to 1.42 to 1.63 m", (): void => {
    const profile = shapeEquineGaitedProfileArchetype(HORSE_PROFILE, "walking");
    assert.equal(profile.body, HORSE_PROFILE.body);
    assert.equal(profile.girth, HORSE_PROFILE.girth);
    const band = profile.bands.withersHeight;
    assert.ok(band !== undefined);
    assert.equal(band.minimum, 1.42);
    assert.equal(band.maximum, 1.63);
    assert.equal(profile.names.saddle, "gaited saddle horse");
    assert.equal(profile.names.bare, "untacked gaited horse");
  });

  test("admits each gaited breed's own gait in the shaped profile table", (): void => {
    const walker = shapeEquineGaitedProfileArchetype(HORSE_PROFILE, "walking");
    const trotter = shapeEquineGaitedProfileArchetype(HORSE_PROFILE, "foxTrotter");
    assert.ok(walker.table.gaits.runningWalk !== undefined);
    assert.ok(trotter.table.gaits.foxTrot !== undefined);
    assert.notEqual(walker.table, HORSE_PROFILE.table);
  });
});
