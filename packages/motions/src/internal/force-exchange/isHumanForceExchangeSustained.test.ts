import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isHumanForceExchangeSustained } from "./isHumanForceExchangeSustained";

describe("isHumanForceExchangeSustained", () => {
  test("accepts a sustained force and rejects an impulse", () => {
    const sustained = { kind: "sustained" as const, subject: "b", at: "wristRight" as const, start: 0, end: 1, force: { x: 0, y: 0, z: 50 } };
    assert.equal(isHumanForceExchangeSustained(sustained), true);
    assert.equal(isHumanForceExchangeSustained({ kind: "impulse", subject: "b", at: "wristRight", time: 0.5, impulse: { x: 0, y: 0, z: 8 } }), false);
  });
});
