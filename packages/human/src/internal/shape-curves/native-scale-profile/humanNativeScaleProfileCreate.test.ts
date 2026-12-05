import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/AutoMovieHumanNativeScaleProfile";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanNativeScaleProfileCreate } from "./humanNativeScaleProfileCreate";

describe("humanNativeScaleProfileCreate", () => {
  const scale: AutoMovieHumanNativeScaleProfile.IScale = humanNativeScaleProfileCreate([
    [0, [1, 2]],
    [10, [3, 2]],
    [20, [3, 4]],
  ]);

  test("passes every site and meets the middle of each rise halfway between two sites", () => {
    assert.deepEqual([0, 5, 10, 15, 20].map(scale), [
      [1, 2],
      [2, 2],
      [3, 2],
      [3, 3],
      [3, 4],
    ]);
    assert.deepEqual(scale.jet(5), { value: [2, 2], first: [0.375, 0], second: [0, 0] });
  });

  test("holds the first and last site's ratios outside them with a zero jet", () => {
    assert.deepEqual([scale(-50), scale(80)], [
      [1, 2],
      [3, 4],
    ]);
    assert.deepEqual(scale.jet(-1), { value: [1, 2], first: [0, 0], second: [0, 0] });
    assert.deepEqual(scale.jet(21), { value: [3, 4], first: [0, 0], second: [0, 0] });
  });

  test("carries a jet whose derivatives are the read's own", () => {
    const delta: number = 1e-4;
    for (const station of [2.5, 7, 13, 18.25]) {
      const jet: AutoMovieHumanNativeScaleProfile.IJet = scale.jet(station);
      assert.deepEqual(jet.value, scale(station));
      for (const k of [0, 1] as const) {
        const slope: number = (scale(station + delta)[k] - scale(station - delta)[k]) / (2 * delta);
        const bend: number = (scale.jet(station + delta).first[k] - scale.jet(station - delta).first[k]) / (2 * delta);
        assert.ok(Math.abs(slope - jet.first[k]) < 1e-8);
        assert.ok(Math.abs(bend - jet.second[k]) < 1e-8);
      }
    }
  });

  test("lists the sites as its breaks and reads constant only when every site holds the same ratios", () => {
    assert.deepEqual([scale.breaks, scale.constant], [[0, 10, 20], null]);
    const flat: AutoMovieHumanNativeScaleProfile.IScale = humanNativeScaleProfileCreate([
      [-5, [1.5, 0.5]],
      [5, [1.5, 0.5]],
    ]);
    assert.deepEqual([flat.breaks, flat.constant, flat(0)], [[-5, 5], [1.5, 0.5], [1.5, 0.5]]);
  });

  test("refuses no sites, sites out of order and a ratio that is not positive", () => {
    assert.throws(() => humanNativeScaleProfileCreate([]), /increasing sites with positive ratios/);
    assert.throws(
      () =>
        humanNativeScaleProfileCreate([
          [3, [1, 1]],
          [3, [1, 1]],
        ]),
      /increasing sites with positive ratios/,
    );
    assert.throws(() => humanNativeScaleProfileCreate([[0, [1, 0]]]), /increasing sites with positive ratios/);
  });
});
