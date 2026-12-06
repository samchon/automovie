import type {
  IAutoMoviePatternPlacement,
  IAutoMoviePatternZoneQuantities,
  IAutoMovieSurfacePattern,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { totalQuantities } from "./totalQuantities";

const A: IAutoMoviePatternZoneQuantities = {
  zone: "a", modules: 2, whole: 1, cut: 1,
  coveredArea: 1.5, consumedArea: 2, wasteArea: 0.5, netRegionArea: 1.6,
};
const B: IAutoMoviePatternZoneQuantities = {
  zone: "b", modules: 1, whole: 1, cut: 0,
  coveredArea: 1, consumedArea: 1, wasteArea: 0, netRegionArea: 1.2,
};

void test("sums the zones and derives waste ratio, joint area and joint length", (): void => {
  const total = totalQuantities(
    { joint: 0.004 } as IAutoMovieSurfacePattern,
    [{}, {}, {}] as IAutoMoviePatternPlacement[],
    [A, B],
  );
  assert.equal(total.modules, 3);
  assert.equal(total.whole, 2);
  assert.equal(total.cut, 1);
  assert.equal(total.coveredArea, 2.5);
  assert.equal(total.consumedArea, 3);
  assert.equal(total.wasteArea, 0.5);
  assert.equal(total.wasteRatio, 0.5 / 3);
  assert.equal(total.jointArea, 1.6 + 1.2 - 2.5);
  assert.equal(total.jointLength, (1.6 + 1.2 - 2.5) / 0.004);
  assert.deepEqual(total.zones, [A, B]);
});

void test("reads zero waste ratio and joint length when nothing was consumed or the joint is closed", (): void => {
  const total = totalQuantities({ joint: 0 } as IAutoMovieSurfacePattern, [], []);
  assert.equal(total.wasteRatio, 0);
  assert.equal(total.jointLength, 0);
});
