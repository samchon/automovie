import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSimple } from "./prepareSimple";

const plain: IAutoMovieHumanLimbGoal = { point: { x: 0, y: 0, z: 0 }, bend: { x: 0, y: 0, z: 1 } };

test("admits a plain goal for an arm and a leg", () => {
  assert.equal(prepareSimple(false)(plain), true);
  assert.equal(prepareSimple(true)(plain), true);
});

test("lets only a leg keep a contact or a plant", () => {
  for (const e of [{ contact: { x: 0, y: 0, z: 0 } }, { planted: true }] as Partial<IAutoMovieHumanLimbGoal>[]) {
    assert.equal(prepareSimple(true)({ ...plain, ...e }), true);
    assert.equal(prepareSimple(false)({ ...plain, ...e }), false);
  }
});

test("refuses every other constraint for either limb", () => {
  const extra: Partial<IAutoMovieHumanLimbGoal>[] = [
    { elbow: "out" as never }, { limits: [] }, { on: "hips" }, { reference: {} as never }, { seed: {} as never },
    { clear: [] }, { clearExternal: [] }, { rests: [] }, { restsOwn: {} as never }, { clearanceOn: {} as never },
  ];
  for (const e of extra)
    for (const leg of [false, true]) assert.equal(prepareSimple(leg)({ ...plain, ...e }), false, Object.keys(e)[0]);
});
