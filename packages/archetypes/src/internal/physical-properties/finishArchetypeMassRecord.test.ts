import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { finishArchetypeMassRecord } from "./finishArchetypeMassRecord";

const CENTRE = { x: 1, y: 2, z: 3 };
const EMPTY = { xx: [], yy: [], zz: [], xy: [], xz: [], yz: [] };

test("sums each tensor component's contributions into one record", (): void => {
  const record = finishArchetypeMassRecord(4, CENTRE, { ...EMPTY, xx: [1, 2], yy: [0.5], zz: [3, -1], xy: [-0.25] });
  assert.deepEqual(record, { mass: 4, centerOfMass: CENTRE, inertia: { xx: 3, yy: 0.5, zz: 2, xy: -0.25, xz: 0, yz: 0 } });
});

test("keeps a component whose running sum passed the largest value but whose total did not", (): void => {
  const max: number = Number.MAX_VALUE;
  assert.equal(finishArchetypeMassRecord(1, CENTRE, { ...EMPTY, xx: [max, max, -max] }).inertia.xx, max);
});

test("refuses a tensor that overflows, a negative axis moment and a nonpositive mass", (): void => {
  const max: number = Number.MAX_VALUE;
  assert.throws(() => finishArchetypeMassRecord(1, CENTRE, { ...EMPTY, yz: [-max, -max] }), Error);
  assert.throws(() => finishArchetypeMassRecord(1, CENTRE, { ...EMPTY, zz: [1, -2] }), Error);
  assert.throws(() => finishArchetypeMassRecord(0, CENTRE, EMPTY), Error);
});
