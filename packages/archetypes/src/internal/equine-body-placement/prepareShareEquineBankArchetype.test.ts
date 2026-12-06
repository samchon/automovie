import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareShareEquineBankArchetype } from "./prepareShareEquineBankArchetype";

describe("prepareShareEquineBankArchetype", (): void => {
  const share = prepareShareEquineBankArchetype([
    { from: 1, to: 4, entry: 1, exit: 0.5, sit: 20 },
    { from: 6, to: 8, entry: 0.5, exit: 0.5, sit: 10 },
  ]);

  test("blends in over the entry and out over the exit by minimum jerk", (): void => {
    // Minimum jerk's share at half its blend is a half; at a quarter, 10/64 - 15/256 + 6/1024.
    assert.ok(Math.abs(share(1.5) - 0.5) <= 1e-12);
    assert.ok(Math.abs(share(3.75) - 0.5) <= 1e-12);
    assert.ok(Math.abs(share(1.25) - (10 / 64 - 15 / 256 + 6 / 1024)) <= 1e-12);
    assert.equal(share(2), 1);
    assert.equal(share(3.5), 1);
  });

  test("reads each window by its own blends", (): void => {
    assert.ok(Math.abs(share(6.25) - 0.5) <= 1e-12);
    assert.equal(share(7), 1);
    assert.ok(Math.abs(share(7.75) - 0.5) <= 1e-12);
  });

  test("holds no share outside every window and at its ends", (): void => {
    for (const t of [0, 1, 4, 5, 6, 8, 9]) assert.ok(share(t) === 0, `${t} s`);
  });
});
