import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import type { IHumanTestPerson } from "./IHumanTestPerson";
import { createHumanTestPerson } from "./createHumanTestPerson";

test("a percentile of a measure lies as far from its mean as in a normal population", (): void => {
  for (const sex of ["female", "male"] as const) {
    const [mean, spread]: readonly number[] = HUMAN_MEASURE_TABLE[sex].stature;
    const at = (stature: number): number => createHumanTestPerson({ sex, percentiles: { stature } }).params.body.anatomy.stature!;
    assert.ok(nclose(at(0.5), mean!, 1e-9));
    // 1.96 standard deviations hold 95 % between them, and 2.326 leave 1 % beyond. A
    // measure's own part and its traits make up the whole spread within 2 %.
    assert.ok(nclose((at(0.975) - mean!) / spread!, 1.95996, 0.04));
    assert.ok(nclose((at(0.99) - mean!) / (at(0.975) - mean!), 2.32635 / 1.95996, 1e-5));
    assert.ok(nclose(at(0.01) + at(0.99), 2 * mean!, 1e-9));
  }
});

test("the sides of a person differ by the stated share and by nothing else", (): void => {
  const even: IHumanTestPerson = createHumanTestPerson({ sex: "female" });
  const apart: IHumanTestPerson = createHumanTestPerson({ sex: "female", apart: 0.1 });
  assert.deepEqual(apart.params.body, even.params.body);
  const [{ hands, feet }, { earPair }] = [apart.params.extremities!, apart.params.head];
  assert.deepEqual(hands!.left, even.params.extremities!.hands!.right);
  assert.ok(nclose(hands!.right.handLength, 1.1 * hands!.left.handLength, 1e-9));
  assert.ok(nclose(feet!.right.footLength, 1.1 * feet!.left.footLength, 1e-9));
  assert.ok(nclose(earPair.right.length, 1.1 * earPair.left.length, 1e-9));
});
