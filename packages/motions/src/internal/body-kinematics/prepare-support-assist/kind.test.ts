import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { SUPPORT_ASSIST_ROLES } from "../../locomotion/SUPPORT_ASSIST_ROLES";
import { supportAssistStep } from "../../locomotion/supportAssistStep";
import { HUMAN_TARGET_DEFAULTS } from "../../reference-frames/HUMAN_TARGET_DEFAULTS";
import { SUPPORT_ASSIST_CONTACTS } from "../../locomotion/SUPPORT_ASSIST_CONTACTS";
import { kind } from "./kind";

describe("kind", () => {
  test("names the meeting by its side and takes, seats and lifts ahead", () => {
    const left = kind("left");
    assert.equal(left.name, "support-assist:left");
    assert.equal(kind("right").name, "support-assist:right");
    assert.equal(left.roles, SUPPORT_ASSIST_ROLES);
    assert.deepEqual(left.contacts, {
      take: HUMAN_TARGET_DEFAULTS.ahead,
      seat: HUMAN_TARGET_DEFAULTS.ahead,
      lift: HUMAN_TARGET_DEFAULTS.ahead,
    });
  });

  test("readies in one step, strokes in two and relaxes over one step per contact", () => {
    const step: number = supportAssistStep();
    assert.deepEqual(kind("left").timing({} as never, {}), { ready: step, stroke: 2 * step, relax: SUPPORT_ASSIST_CONTACTS.length * step });
  });
});
