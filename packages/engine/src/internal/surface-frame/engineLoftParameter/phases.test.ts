import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { phases } from "./phases";

function close(actual: number[], expected: number[]): void {
  actual.forEach((value: number, i: number): void => assert.ok(Math.abs(value - expected[i]!) < 1e-14));
}

test("reads polar phases about the area centroid", () => {
  // The diamond's centroid is (1, 1).
  close(phases("polar", [[2, 1], [1, 2], [0, 1], [1, 0]]), [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]);
});

test("anchors sagittal phases at the centroid's crossings", () => {
  close(phases("sagittal", [[3, 2], [2, 3], [1, 2], [2, 1]]), [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]);
});
