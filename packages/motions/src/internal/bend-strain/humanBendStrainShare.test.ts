import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanBendStrainHalf } from "./humanBendStrainHalf";
import { humanBendStrainShare } from "./humanBendStrainShare";

test("normalizes signed departures by half the clinical movement range", (): void => {
  const half = humanBendStrainHalf({ min: -20, max: 60 });
  assert.equal(half, 40);
  assert.deepStrictEqual(
    [-40, -20, 0, 20, 40, 80].map((departure) =>
      humanBendStrainShare(departure, half),
    ),
    [1, 0.25, 0, 0.25, 1, 4],
  );
});

test("contributes zero strain for absent, locked and empty joint ranges", (): void => {
  assert.equal(humanBendStrainHalf(null), null);
  assert.equal(humanBendStrainHalf({ min: 15, max: 15 }), null);
  assert.equal(humanBendStrainHalf({ min: 16, max: 15 }), null);
  assert.equal(humanBendStrainShare(90, null), 0);
});
