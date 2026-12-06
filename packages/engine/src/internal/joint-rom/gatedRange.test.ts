import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gatedRange } from "./gatedRange";

const UNGATED = { flexion: { min: -10, max: 10 }, abduction: null, twist: null };

describe("gatedRange", (): void => {
  test("reads no frame for an ungated constraint", (): void => {
    assert.equal(gatedRange("neck", UNGATED, undefined), undefined);
    assert.equal(gatedRange("neck", { ...UNGATED, swingTwist: null }, undefined), undefined);
  });

  test("prefers the caller's prepared frame for a gated constraint", (): void => {
    const rig = {} as never;
    assert.equal(gatedRange("neck", { ...UNGATED, swingTwist: {} as never }, rig), rig);
  });
});
