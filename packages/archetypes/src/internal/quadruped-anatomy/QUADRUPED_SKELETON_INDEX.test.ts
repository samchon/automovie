import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { QUADRUPED_SKELETON_BONES } from "./QUADRUPED_SKELETON_BONES";
import { QUADRUPED_SKELETON_INDEX } from "./QUADRUPED_SKELETON_INDEX";

describe("QUADRUPED_SKELETON_INDEX", (): void => {
  test("places each bone where the parent-first order lists it", (): void => {
    assert.equal(QUADRUPED_SKELETON_INDEX.trunk, 0);
    assert.equal(QUADRUPED_SKELETON_INDEX.hindquarters, 1);
    assert.equal(QUADRUPED_SKELETON_INDEX.neck, 2);
    assert.equal(QUADRUPED_SKELETON_INDEX.tail, 5);
    assert.equal(QUADRUPED_SKELETON_INDEX.head, 8);
    assert.equal(QUADRUPED_SKELETON_INDEX.leftForeRadius, 13);
    assert.equal(QUADRUPED_SKELETON_INDEX.rightForePastern, 22);
  });

  test("names every bone once, with no other key", (): void => {
    assert.equal(Object.keys(QUADRUPED_SKELETON_INDEX).length, 23);
    QUADRUPED_SKELETON_BONES.forEach((bone, index): void =>
      assert.equal(QUADRUPED_SKELETON_INDEX[bone], index),
    );
  });

  test("lists each limb chain parent first", (): void => {
    for (const side of ["left", "right"]) {
      const fore = ["ForeScapula", "ForeHumerus", "ForeRadius", "ForeCannon", "ForePastern"];
      const hind = ["HindFemur", "HindTibia", "HindCannon", "HindPastern"];
      for (const chain of [fore, hind]) {
        const index: Map<string, number> = new Map(Object.entries(QUADRUPED_SKELETON_INDEX));
        const places: number[] = chain.map((name: string): number => {
          const place: number | undefined = index.get(`${side}${name}`);
          assert.ok(place !== undefined, `${side}${name} is a bone`);
          return place;
        });
        places.reduce((previous: number, place: number): number => {
          assert.ok(previous < place, `${side} ${chain.join(", ")}`);
          return place;
        });
      }
    }
    assert.ok(QUADRUPED_SKELETON_INDEX.neck < QUADRUPED_SKELETON_INDEX.head);
    assert.ok(QUADRUPED_SKELETON_INDEX.hindquarters < QUADRUPED_SKELETON_INDEX.leftHindFemur);
  });
});
