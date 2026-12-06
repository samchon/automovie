import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { constraintSwingCandidates } from "./constraintSwingCandidates";

// cos(theta / 2) has extrema where theta is a multiple of 360 degrees: maxima
// at 0 mod 720, minima at 360 mod 720.
describe("constraintSwingCandidates", (): void => {
  test("an immobile axis is the single zero angle", (): void => {
    assert.deepEqual(constraintSwingCandidates(null), [0]);
  });

  test("an inverted range is refused", (): void => {
    assert.equal(constraintSwingCandidates({ min: 10, max: -10 }), null);
  });

  test("a degenerate range is its one endpoint", (): void => {
    assert.deepEqual(constraintSwingCandidates({ min: 30, max: 30 }), [30]);
  });

  test("a range strictly between extrema holds only its endpoints", (): void => {
    assert.deepEqual(constraintSwingCandidates({ min: 10, max: 300 }), [10, 300]);
  });

  test("a range around zero adds the zero maximum", (): void => {
    const candidates: number[] | null = constraintSwingCandidates({ min: -90, max: 90 });
    assert.equal(candidates?.length, 3);
    assert.ok(candidates?.[2] === 0);
  });

  test("interior extrema at 0 and 360 mod 720 are added once each", (): void => {
    assert.deepEqual(constraintSwingCandidates({ min: 100, max: 800 }), [100, 800, 720, 360]);
    assert.deepEqual(constraintSwingCandidates({ min: -400, max: -100 }), [-400, -100, -360]);
  });

  test("an extremum on an endpoint is not repeated", (): void => {
    assert.deepEqual(constraintSwingCandidates({ min: 0, max: 360 }), [0, 360]);
  });
});
