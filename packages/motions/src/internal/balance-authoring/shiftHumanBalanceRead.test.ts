import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";
import { shiftHumanBalanceRead } from "./shiftHumanBalanceRead";

const reading = { placed: { centre: { x: 1, y: 0.9, z: 0 } } } as unknown as IAuthoredHumanBalanceRead;

test("keeps the reading without a shift", () => {
  assert.equal(shiftHumanBalanceRead(reading, undefined), reading);
});

test("moves only the placed centre by the shift, leaving the reading itself untouched", () => {
  const shifted = shiftHumanBalanceRead(reading, { x: -1, y: 0, z: 0.5 });
  assert.deepEqual(shifted.placed.centre, { x: 0, y: 0.9, z: 0.5 });
  assert.deepEqual(reading.placed.centre, { x: 1, y: 0.9, z: 0 });
});
