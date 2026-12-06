import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanBendStrainHalvesOf } from "./humanBendStrainHalvesOf";

test("reads flexion, abduction and twist halves in that order", (): void => {
  assert.deepEqual(
    humanBendStrainHalvesOf({
      flexion: { min: -60, max: 180 },
      abduction: { min: -30, max: 170 },
      twist: { min: -90, max: 90 },
    }),
    [120, 100, 90],
  );
});

test("reads no half for an absent constraint or an axis it leaves out", (): void => {
  assert.deepEqual(humanBendStrainHalvesOf(null), [null, null, null]);
  assert.deepEqual(
    humanBendStrainHalvesOf({ flexion: { min: 0, max: 90 }, abduction: null, twist: null }),
    [45, null, null],
  );
});
