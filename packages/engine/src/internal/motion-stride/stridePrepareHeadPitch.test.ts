import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stridePrepareHeadPitch } from "./stridePrepareHeadPitch";

describe("stridePrepareHeadPitch", () => {
  test("support timing nods twice per stride, lowest at the reference", () => {
    const pitch = stridePrepareHeadPitch("support", 4, 0.1);
    assert.equal(pitch(0.1), -4);
    assert.ok(Math.abs(pitch(0.35) - 4) < 1e-12);
    assert.ok(Math.abs(pitch(0.6) + 4) < 1e-12);
  });
  test("bob timing ignores the reference", () => {
    const pitch = stridePrepareHeadPitch("bob", 3, 0.4);
    assert.equal(pitch(0), -3);
    assert.ok(Math.abs(pitch(0.25) - 3) < 1e-12);
  });
  test("lead timing nods once per stride, highest at the reference", () => {
    const pitch = stridePrepareHeadPitch("lead", 2, 0.25);
    assert.equal(pitch(0.25), 2);
    assert.ok(Math.abs(pitch(0.75) + 2) < 1e-12);
  });
});
