import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HORSE_PROFILE } from "../quadruped-anatomy/HORSE_PROFILE";
import { EQUINE_ICELANDIC_PROFILE_TABLE } from "./EQUINE_ICELANDIC_PROFILE_TABLE";
import { shapeEquineIcelandicProfile } from "./shapeEquineIcelandicProfile";

describe("shapeEquineIcelandicProfile", (): void => {
  const profile = shapeEquineIcelandicProfile(HORSE_PROFILE);

  test("keeps the horse's producer, rig and other bands", (): void => {
    assert.equal(profile.archetype, HORSE_PROFILE.archetype);
    assert.equal(profile.body, HORSE_PROFILE.body);
    for (const key of Object.keys(HORSE_PROFILE.bands))
      if (key !== "withersHeight") assert.equal(Reflect.get(profile.bands, key), Reflect.get(HORSE_PROFILE.bands, key), key);
  });

  test("names every tack as Icelandic and narrows the withers band to the cohort", (): void => {
    assert.deepEqual(profile.names, {
      saddle: "Icelandic saddle horse",
      harness: "Icelandic driving horse",
      both: "Icelandic postilion horse",
      pack: "Icelandic pack horse",
      bare: "untacked Icelandic horse",
    });
    assert.notEqual(profile.bands.withersHeight, HORSE_PROFILE.bands.withersHeight);
  });

  test("scales the cohort girth with height and selects the Icelandic gaits", (): void => {
    assert.ok(Math.abs(profile.girth(1.38) - 1.66) <= 1e-12);
    assert.ok(Math.abs(profile.girth(0.69) - 0.83) <= 1e-12);
    assert.equal(profile.mass, 366);
    assert.equal(profile.table, EQUINE_ICELANDIC_PROFILE_TABLE);
  });
});
