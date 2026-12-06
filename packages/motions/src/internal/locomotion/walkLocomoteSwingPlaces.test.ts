import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkLocomoteSwingPlaces } from "./walkLocomoteSwingPlaces";

describe("walkLocomoteSwingPlaces", () => {
  test("indexes each foot's footfalls by place, the first swing at a place winning", () => {
    const places = walkLocomoteSwingPlaces([
      { side: "left", place: 1, off: 0, on: 0.5 },
      { side: "right", place: 0, off: 0.5, on: 1 },
      { side: "left", place: 1, off: 1, on: 1.5 },
      { side: "left", place: 3, off: 1.5, on: 2 },
    ]);
    assert.deepStrictEqual(places.right, [1]);
    assert.equal(places.left.length, 4);
    assert.equal(places.left[0], undefined);
    assert.equal(places.left[1], 0);
    assert.equal(places.left[2], undefined);
    assert.equal(places.left[3], 3);
  });

  test("leaves both feet empty without swings", () => {
    assert.deepStrictEqual(walkLocomoteSwingPlaces([]), { left: [], right: [] });
  });
});
