import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanContactSeconds } from "./humanContactSeconds";

const EVENTS = [
  { name: "ready", time: 0.2 },
  { name: "contact", time: 0.75 },
  { name: "contact", time: 1.1 },
];

describe("humanContactSeconds", () => {
  test("reads the first event of the named contact", () => {
    assert.equal(humanContactSeconds({ contact: "contact", events: EVENTS }), 0.75);
    assert.equal(humanContactSeconds({ contact: "ready", events: EVENTS }), 0.2);
  });

  test("reads nothing when the plan names no contact", () => {
    assert.equal(humanContactSeconds({ events: EVENTS }), undefined);
    assert.equal(humanContactSeconds({ contact: undefined, events: [] }), undefined);
  });

  test("throws when the named contact is none of the plan's events", () => {
    assert.throws(
      () => humanContactSeconds({ contact: "release", events: EVENTS }),
      /release/,
    );
  });
});
