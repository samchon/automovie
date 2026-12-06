import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { retargetingValidateRetargetContacts } from "./retargetingValidateRetargetContacts";

describe("retargetingValidateRetargetContacts", () => {
  test("ignores an absent or disabled policy", () => {
    const collector = new AutoMovieEngineViolationCollector();
    retargetingValidateRetargetContacts(undefined, 1, collector);
    retargetingValidateRetargetContacts({ enabled: false, tolerance: -1 } as never, 1, collector);
    assert.equal(collector.items.length, 0);
  });
  test("checks the tolerance and each hand window against the clip", () => {
    const collector = new AutoMovieEngineViolationCollector();
    retargetingValidateRetargetContacts({ tolerance: -0.1, hands: [{ start: 0.5, end: 2 }, { start: 0.8, end: 0.4 }] } as never, 1, collector);
    assert.deepEqual(collector.items.map((v) => [v.kind, v.path]), [
      ["range", "$input.contacts.tolerance"],
      ["range", "$input.contacts.hands[0].end"],
      ["temporal", "$input.contacts.hands[1].end"],
    ]);
  });
});
