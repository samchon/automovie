import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { betterPlant } from "./betterPlant";

const joint = { bone: "rightLowerArm" as const, flexion: 0, abduction: 0, twist: 0 };
const fitted = (residual: number) => ({
  kind: "fitted" as const,
  residual,
  continuity: (): number => 0,
  upper: { ...joint, bone: "rightUpperArm" as const },
  lower: joint,
});

describe("betterPlant", () => {
  test("takes a candidate that ranks first", () => {
    const best = { kind: "source" as const, residual: 1e-3, continuity: (): number => 0 };
    const candidate = fitted(0);
    assert.equal(betterPlant(best, candidate), candidate);
  });

  test("keeps the best so far on a full tie", () => {
    const best = fitted(1e-3);
    assert.equal(betterPlant(best, fitted(1e-3)), best);
  });
});
