import { assert, test } from "../../../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwungAt } from "./prepareSwungAt";

const step = { start: 1, land: 1.5 } as Parameters<typeof prepareSwungAt>[2];
const from = { ankle: { x: 0, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, toes: 0 } as Parameters<typeof prepareSwungAt>[3];
const at = (share: number) =>
  ({ placement: { ankle: { x: 0, y: 0.12, z: 0.4 * share }, rotation: from.rotation }, toes: 0 }) as ReturnType<Parameters<typeof prepareSwungAt>[4]>;
const normal = { x: 1, y: 0, z: 0 };
const swing = prepareSwungAt((u) => u, 0.2, step, from, at, normal, 0.06);

test("starts at the settled foot and lands on the walking swing's end", () => {
  assert.deepEqual(swing(1).placement.ankle, from.ankle);
  assert.deepEqual(swing(1.5).placement.ankle, at(1).placement.ankle);
});

test("rises in place before following the walking swing", () => {
  const rising = swing(1.05).placement.ankle;
  assert.equal(rising.x, 0);
  assert.equal(rising.z, 0);
  assert.ok(rising.y > from.ankle.y);
  assert.equal(swing(1.05).swing.u, 0);
});

test("bows the swing by the full bow at its middle along the given unit, and by none at its ends", () => {
  // The travel's middle: u = 0.2 + 0.8 / 2, the swing's second 1 + 0.6 * 0.5.
  const middle = swing(1.3);
  assert.ok(Math.abs(middle.placement.ankle.x - 0.06) < 1e-15);
  assert.ok(Math.abs(middle.placement.ankle.z - 0.2) < 1e-15);
  assert.ok(Math.abs(middle.swing.u - 0.5) < 1e-15);
  assert.ok(Math.abs(middle.ratio - 0.6) < 1e-15);
});
