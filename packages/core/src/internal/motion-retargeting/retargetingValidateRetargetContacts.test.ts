import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import { retargetingValidateRetargetContacts } from "./retargetingValidateRetargetContacts";

describe("retargetingValidateRetargetContacts", () => {
  test("rejects invalid inferred speeds and skips unused speed for authored holds", (): void => {
    const collector: AutoMovieCoreViolationCollector = new AutoMovieCoreViolationCollector();
    for (const plantSpeed of [-1, Infinity, NaN])
      retargetingValidateRetargetContacts({ plantSpeed }, 1, collector);
    retargetingValidateRetargetContacts({ plantSpeed: NaN, plants: [] }, 1, collector);
    assert.equal(collector.items.length, 3);
    for (const item of collector.items) assert.equal(item.path, "$input.contacts.plantSpeed");
  });
  test("ignores an absent or disabled policy", () => {
    const collector = new AutoMovieCoreViolationCollector();
    retargetingValidateRetargetContacts(undefined, 1, collector);
    retargetingValidateRetargetContacts({ enabled: false, tolerance: -1 } as never, 1, collector);
    assert.equal(collector.items.length, 0);
  });
  test("checks the tolerance and each hand window against the clip", () => {
    const collector = new AutoMovieCoreViolationCollector();
    retargetingValidateRetargetContacts({ tolerance: -0.1, hands: [{ start: 0.5, end: 2 }, { start: 0.8, end: 0.4 }] } as never, 1, collector);
    assert.deepEqual(collector.items.map((v) => [v.kind, v.path]), [
      ["range", "$input.contacts.tolerance"],
      ["range", "$input.contacts.hands[0].end"],
      ["temporal", "$input.contacts.hands[1].end"],
    ]);
  });
});
