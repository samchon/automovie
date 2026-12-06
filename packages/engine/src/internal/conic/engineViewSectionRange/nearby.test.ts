import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measure } from "./measure";
import { nearby } from "./nearby";

const E: number = Math.SQRT2 - 1;
const box = { extents: [1, 1, 1, 1] as [number, number, number, number] };

test("accepts the ellipse within the tolerance of its girth", (): void => {
  const family = nearby(box, [0, 0, 0, 0], measure(box, [E, E, E, E]).girth + 5e-7);
  assert.notEqual(family.accepted, undefined);
  assert.equal(family.range, null);
});

test("brackets a nearby girth between the ellipse and one probe", (): void => {
  const larger = nearby(box, [0, 0, 0, 0], 6.5);
  assert.deepEqual(larger.range!.shoulder, [E, (E + 1) / 2]);
  assert.ok(larger.range!.girth[0] <= 6.5 && 6.5 <= larger.range!.girth[1]);
  const smaller = nearby(box, [0, 0, 0, 0], 6.1);
  assert.deepEqual(smaller.range!.shoulder, [E / 2, E]);
  assert.equal(smaller.range!.girth[1], measure(box, [E, E, E, E]).girth);
});

test("leaves the range open when the probe does not bracket the girth", (): void => {
  assert.equal(nearby(box, [0, 0, 0, 0], 7.99).range, null);
});

test("reads any shoulder of the family", (): void => {
  const family = nearby(box, [0.01, 0, 0, 0], 6.5);
  const trial = family.at(0.3);
  assert.deepEqual(trial.source.shoulders, [0.31, 0.3, 0.3, 0.3]);
  assert.equal(trial.fault, null);
});
