import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareEnvelopeEquineExpressionAdmission } from "./prepareEnvelopeEquineExpressionAdmission";

describe("prepareEnvelopeEquineExpressionAdmission", (): void => {
  const envelope = prepareEnvelopeEquineExpressionAdmission({ kind: "ear", side: "left", carriage: "pinned", from: 1, to: 5, ease: 1 });

  test("is closed at and beyond both ends and whole between the eases", (): void => {
    for (const t of [0, 1, 5, 6]) assert.equal(envelope(t), 0, `${t} s`);
    for (const t of [2, 3, 4]) assert.equal(envelope(t), 1, `${t} s`);
  });

  test("eases in and out by minimum jerk, a half at each ease's middle, symmetric about the cue's centre", (): void => {
    assert.ok(Math.abs(envelope(1.5) - 0.5) <= 1e-12);
    assert.ok(Math.abs(envelope(4.5) - 0.5) <= 1e-12);
    // 10 s^3 - 15 s^4 + 6 s^5 at s = 0.25.
    assert.ok(Math.abs(envelope(1.25) - (10 / 64 - 15 / 256 + 6 / 1024)) <= 1e-12);
    for (const d of [0.1, 0.4, 0.8]) assert.ok(Math.abs(envelope(1 + d) - envelope(5 - d)) <= 1e-12, `${d} s`);
  });
});
