import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHumanMaterialContactIntervals } from "./prepareHumanMaterialContactIntervals";

test("finds no intervals over an empty span", () => {
  assert.deepEqual(prepareHumanMaterialContactIntervals(2, 2)(() => -1), []);
});

test("opens contact from the start while touching and closes it where the gap opens", () => {
  const [window, ...rest] = prepareHumanMaterialContactIntervals(0, 3)((t: number): number => t - 1);
  assert.equal(rest.length, 0);
  assert.equal(window!.start, 0);
  assert.ok(nclose(window!.end, 1, 1e-5));
});

test("brackets each touch between its crossings and keeps one still touching at the end", () => {
  const windows = prepareHumanMaterialContactIntervals(0, 4)((t: number): number => (t - 1) * (t - 2) * (t - 3));
  // Touching where the cubic is at most zero: before 1 (from the start) and between 2 and 3.
  assert.equal(windows.length, 2);
  assert.ok(nclose(windows[0]!.end, 1, 1e-5));
  assert.ok(nclose(windows[1]!.start, 2, 1e-5) && nclose(windows[1]!.end, 3, 1e-5));
  const open = prepareHumanMaterialContactIntervals(0, 2)((t: number): number => 1 - t);
  assert.equal(open.length, 1);
  assert.equal(open[0]!.end, 2);
});
