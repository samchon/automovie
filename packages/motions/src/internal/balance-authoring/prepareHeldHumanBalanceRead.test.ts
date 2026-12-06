import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHeldHumanBalanceRead } from "./prepareHeldHumanBalanceRead";

test("prepares a held reading once and keeps its live sample times", () => {
  let preparations = 0;
  const samples: number[] = [];
  const read = prepareHeldHumanBalanceRead(() => {
    preparations += 1;
    return (second) => {
      samples.push(second);
      return 3 * second;
    };
  });

  assert.equal(preparations, 1);
  assert.deepEqual(samples, []);
  assert.deepEqual([read(2), read(0.25), read(1)], [6, 0.75, 3]);
  assert.deepEqual(samples, [2, 0.25, 1]);
  assert.equal(preparations, 1);
});

test("defers one preparation refusal to every requested reading", () => {
  const refusal = new Error("prepared support refused");
  let preparations = 0;
  const read = prepareHeldHumanBalanceRead(() => {
    preparations += 1;
    throw refusal;
  });

  assert.throws(() => read(0), (reason) => reason === refusal);
  assert.throws(() => read(3), (reason) => reason === refusal);
  assert.equal(preparations, 1);
});
