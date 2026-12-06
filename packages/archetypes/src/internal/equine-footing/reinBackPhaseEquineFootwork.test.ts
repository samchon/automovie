import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { reinBackPhaseEquineFootwork } from "./reinBackPhaseEquineFootwork";

describe("reinBackPhaseEquineFootwork", (): void => {
  test("moves the left fore with the right hind, half a stride from the other diagonal", (): void => {
    assert.equal(reinBackPhaseEquineFootwork("leftFore"), 0);
    assert.equal(reinBackPhaseEquineFootwork("rightHind"), 0);
    assert.equal(reinBackPhaseEquineFootwork("rightFore"), 0.5);
    assert.equal(reinBackPhaseEquineFootwork("leftHind"), 0.5);
  });
});
