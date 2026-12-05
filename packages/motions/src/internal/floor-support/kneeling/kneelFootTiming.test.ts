import { assert, test } from "../../../../../../test/src/support/unit";
import type { IKneelFootKey } from "./IKneelFootKey";
import { kneelFootArrival } from "./kneelFootArrival";
import { kneelFootDeparture } from "./kneelFootDeparture";

test("reserves the first or last fifth of a moving toe-supported phase", () => {
  const flat: IKneelFootKey = {
    at: { x: 0, y: 0, z: 0 },
    heading: 0,
    pitch: 0,
    toes: 0,
    planted: true,
  };
  const toe: IKneelFootKey = {
    ...flat,
    at: { x: 0.2, y: 0, z: 0 },
    pitch: -50,
  };
  assert.deepEqual(
    [kneelFootDeparture(flat, toe), kneelFootArrival(flat, toe)],
    [0, 0.8],
  );
  assert.ok(Math.abs(kneelFootDeparture(toe, flat) - 0.2) <= 1e-12);
  assert.equal(kneelFootArrival(toe, flat), 1);
  const still: IKneelFootKey = { ...toe, at: { x: 0.20005, y: 0, z: 0 } };
  assert.deepEqual(
    [kneelFootDeparture(toe, still), kneelFootArrival(toe, still)],
    [0, 1],
  );
});
