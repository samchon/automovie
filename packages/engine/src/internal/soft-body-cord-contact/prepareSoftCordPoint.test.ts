import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftCordPoint } from "./prepareSoftCordPoint";

test("reads a point a share along the segment from one particle to the next", () => {
  const buffer: Float64Array = Float64Array.from([0, 0, 0, 4, 0, -8, 8, 4, 0]);
  const quarter = prepareSoftCordPoint(1, 0.25);
  assert.deepEqual(
    [0, 1, 2].map((axis: number): number => quarter(buffer, axis)),
    [5, 1, -6],
  );
});

test("reads the segment's ends at shares zero and one", () => {
  const buffer: Float64Array = Float64Array.from([1, 2, 3, 7, 8, 9]);
  assert.equal(prepareSoftCordPoint(0, 0)(buffer, 2), 3);
  assert.equal(prepareSoftCordPoint(0, 1)(buffer, 2), 9);
});
