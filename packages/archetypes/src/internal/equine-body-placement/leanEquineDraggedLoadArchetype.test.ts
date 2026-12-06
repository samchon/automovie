import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeEquineDraggedLoad } from "../../animals/AutoMovieArchetypeEquineDraggedLoad";
import { leanEquineDraggedLoadArchetype } from "./leanEquineDraggedLoadArchetype";

describe("leanEquineDraggedLoadArchetype", (): void => {
  test("leans by the draught's share of the horse's capacity, clamped to none and to the whole lean", (): void => {
    const lean: number = AutoMovieArchetypeEquineDraggedLoad.LEAN;
    for (const [draught, share] of [
      [0, 0],
      [250, 0.25],
      [1000, 1],
      [3000, 1],
      [-50, 0],
    ]) {
      const read = leanEquineDraggedLoadArchetype(draught ?? 0, 1000);
      for (const t of [0, 2.5]) assert.equal(read(t), lean * (share ?? Number.NaN), `${draught} N at ${t} s`);
    }
  });
});
