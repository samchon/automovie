import { assert, test } from "../../../../../../test/src/support/unit";
import { measureCrabWalkRoute } from "./measureCrabWalkRoute";
import { planCrabWalkContacts } from "./planCrabWalkContacts";
import { prepareCrabWalkClock } from "./prepareCrabWalkClock";
import type { ICrabWalkClock } from "./ICrabWalkClock";

test("books alternating plants through the first swing and final hold", () => {
  const route = measureCrabWalkRoute({ x: 0, y: 8, z: 0.3 }, 1);
  assert.deepEqual(route, { distance: 0.3, cycles: 2 });
  const clock: ICrabWalkClock = prepareCrabWalkClock(route, {
    settled: 1,
    arrived: 5,
    end: 6,
    ratio: (second: number): number => (second - 1) / 4,
  });
  assert.equal(clock.stride, 0.15);
  assert.deepEqual([clock.at(0), clock.at(0.5), clock.at(2)], [1, 2, 5]);
  const ground = { kind: "ground" };
  assert.deepEqual(
    planCrabWalkContacts(clock, [
      { part: "rightHand", phase: 0 },
      { part: "rightFoot", phase: 0.5 },
    ]),
    [
      { part: "rightHand", kind: "plant", start: 2 / 6, end: 3 / 6, support: ground },
      { part: "rightHand", kind: "plant", start: 4 / 6, end: 1, support: ground },
      { part: "rightFoot", kind: "plant", start: 1 / 6, end: 2 / 6, support: ground },
      { part: "rightFoot", kind: "plant", start: 3 / 6, end: 4 / 6, support: ground },
      { part: "rightFoot", kind: "plant", start: 5 / 6, end: 1, support: ground },
    ],
  );
});
