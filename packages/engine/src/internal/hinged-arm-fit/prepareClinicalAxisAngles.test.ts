import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareClinicalAxisAngles } from "./prepareClinicalAxisAngles";

describe("prepareClinicalAxisAngles", () => {
  test("reads clinical = sign rig + neutral and its inverse", () => {
    const axis = prepareClinicalAxisAngles({ sign: -1, neutral: 10 });
    assert.equal(axis.clinical(30), -20);
    assert.equal(axis.rig(-20), 30);
    assert.equal(axis.zero, 10);
    assert.equal(axis.half, -170);
  });

  test("reads rig angles as clinical without a frame", () => {
    const axis = prepareClinicalAxisAngles(undefined);
    assert.equal(axis.clinical(42), 42);
    assert.equal(axis.zero, 0);
    assert.equal(axis.half, 180);
  });
});
