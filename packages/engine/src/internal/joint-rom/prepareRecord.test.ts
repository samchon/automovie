import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecord } from "./prepareRecord";

describe("prepareRecord", () => {
  test("returns the input when every channel is unchanged, by Object.is", () => {
    const record = prepareRecord("leftUpperArm");
    const input = { bone: "leftUpperArm" as const, flexion: 10, abduction: null, twist: -0 };
    assert.equal(record(10, null, -0, input), input);
  });

  test("builds a fresh joint when a channel changes or no input is given", () => {
    const record = prepareRecord("leftUpperArm");
    const input = { bone: "leftUpperArm" as const, flexion: 10, abduction: null, twist: 0 };
    // -0 differs from 0 by Object.is.
    assert.deepEqual(record(10, null, -0, input), { bone: "leftUpperArm", flexion: 10, abduction: null, twist: -0 });
    assert.notEqual(record(10, null, -0, input), input);
    assert.deepEqual(record(1, 2, 3, undefined), { bone: "leftUpperArm", flexion: 1, abduction: 2, twist: 3 });
  });
});
