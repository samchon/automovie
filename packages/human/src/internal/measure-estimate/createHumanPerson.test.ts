import { nclose } from "@automovie/config";
import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { completeHumanMeasures } from "../model/completeHumanMeasures";
import { PEOPLE } from "../test/people/PEOPLE";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";

const { fromRecord } = AutoMovieHumanParameters;

test("a percentile of a measure lies as far from its mean as in a normal population", (): void => {
  for (const sex of ["female", "male"] as const) {
    const [mean, spread]: readonly number[] = HUMAN_MEASURE_TABLE[sex].stature;
    const at = (stature: number): number => fromRecord({ sex, percentiles: { stature } }).parameters.body.anatomy.stature!;
    assert.ok(nclose(at(0.5), mean!, 1e-9));
    // 1.96 standard deviations hold 95 % between them, and 2.326 leave 1 % beyond. A
    // measure's own part and its traits make up the whole spread within 2 %.
    assert.ok(nclose((at(0.975) - mean!) / spread!, 1.95996, 0.04));
    assert.ok(nclose((at(0.99) - mean!) / (at(0.975) - mean!), 2.32635 / 1.95996, 1e-5));
    assert.ok(nclose(at(0.01) + at(0.99), 2 * mean!, 1e-9));
  }
});

test("refuses percentile shares outside the open interval (0, 1)", (): void => {
  for (const invalid of [0, 1, -0.1, 1.2, Number.NaN, Infinity, -Infinity]) {
    assert.throws(
      () => fromRecord({ sex: "female", percentiles: { stature: invalid } }),
      RangeError,
      `expected RangeError for share=${String(invalid)}`,
    );
  }
});

test("the sides of a person differ by the stated share and by nothing else", (): void => {
  const { parameters: even } = fromRecord({ sex: "female" });
  const { parameters: apart } = fromRecord({ sex: "female", apart: 0.1 });
  assert.deepEqual(apart.body, even.body);
  const [{ hands, feet }, { earPair }] = [apart.extremities!, apart.head];
  assert.deepEqual(hands!.left, even.extremities!.hands!.right);
  assert.ok(nclose(hands!.right.handLength, 1.1 * hands!.left.handLength, 1e-9));
  assert.ok(nclose(feet!.right.footLength, 1.1 * feet!.left.footLength, 1e-9));
  assert.ok(nclose(earPair.right.length, 1.1 * earPair.left.length, 1e-9));
});

test("each stated measure stands in its field, and a weight on the scale changes none", (): void => {
  const record = { sex: "male", measures: { stature: 1800, chestDepth: 260, handLength: 200, palmLength: 118, footLength: 280, headLength: 200, headBreadth: 150 } } as const;
  const { massKg, parameters: { body, head, extremities } } = fromRecord(record);
  assert.deepEqual([body.anatomy.stature, body.anatomy.chestDepth], [1800, 260]);
  assert.deepEqual([extremities!.hands!.left.handLength, extremities!.hands!.right.palmLength, extremities!.feet!.left.footLength], [200, 118, 280]);
  assert.equal(head.length, 200);
  assert.ok(nclose(head.cephalicIndex, 75, 1e-9));
  assert.ok(massKg > 0);
  const weighed: AutoMovieHumanParameters.IPerson = fromRecord({ ...record, massKg: 100 });
  assert.equal(weighed.massKg, 100);
  assert.deepEqual(weighed.parameters, { body, head, extremities });
  // A mass that the body shows makes it fuller.
  const heavy: AutoMovieHumanParameters.IPerson = fromRecord({ ...record, measures: { ...record.measures, mass: 120 } });
  assert.equal(heavy.massKg, 120);
  assert.ok(heavy.parameters.body.anatomy.waistCircumference! > body.anatomy.waistCircumference!);
});

test("a completed person has the body of one who states the few measures alone", (): void => {
  for (const [name, record] of Object.entries(PEOPLE).filter(([, one]) => "massKg" in one)) {
    const { parameters } = fromRecord(record);
    const few = { body: { anatomy: { sex: record.sex, ...("measures" in record ? record.measures : {}) } } };
    const { head, extremities } = completeHumanMeasures(few);
    const read = humanBodyAnatomyResolve(parameters);
    for (const [key, value] of Object.entries(humanBodyAnatomyResolve({ ...few, head, extremities })))
      assert.ok(typeof value !== "number" || nclose(value, read[key as Exclude<keyof IAutoMovieHumanBodyMeasures, "sex">]!, 1e-6), `${name} ${key}`);
    same(extremities, parameters.extremities, name);
    same(head, parameters.head, name);
  }
});

/** The same fields with the same numbers, but for rounding. */
function same(expected: unknown, actual: unknown, path: string): void {
  if (typeof expected === "number") return assert.ok(typeof actual === "number" && nclose(actual, expected, 1e-6), path);
  if (typeof expected !== "object" || expected === null) return assert.equal(actual, expected, path);
  assert.deepEqual(Object.keys(actual as object).sort(), Object.keys(expected).sort(), path);
  for (const [key, value] of Object.entries(expected)) same(value, (actual as Record<string, unknown>)[key], `${path}.${key}`);
}
