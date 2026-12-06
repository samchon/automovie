import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planLength } from "./planLength";

test("sums plan legs and ignores climbs", () => {
  assert.equal(
    planLength([
      { x: 0, y: 0, z: 0 },
      { x: 3, y: 5, z: 4 },
      { x: 3, y: -1, z: 4 },
      { x: 3, y: 0, z: 10 },
    ]),
    11,
  );
});

test("a route of one point or none has no length", () => {
  assert.equal(planLength([{ x: 1, y: 1, z: 1 }]), 0);
  assert.equal(planLength([]), 0);
});
