import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanMeetingKindEdge } from "./humanMeetingKindEdge";

describe("humanMeetingKindEdge", () => {
  test("places the contact on the reach sphere: edge² + dy² = radius²", () => {
    for (const [radius, dy] of [
      [0.7, 0],
      [0.7, 0.3],
      [0.7, -0.3],
      [1.2, 1.1],
    ] as const) {
      const edge: number = humanMeetingKindEdge(radius, dy);
      assert.ok(nclose(edge * edge + dy * dy, radius * radius, 1e-12), `${radius}:${dy}`);
    }
    assert.ok(nclose(humanMeetingKindEdge(0.5, 0.3), 0.4, 1e-12));
  });

  test("reaches no floor distance at or beyond the full reach above or below", () => {
    assert.equal(humanMeetingKindEdge(0.6, 0.6), 0);
    assert.equal(humanMeetingKindEdge(0.6, 0.9), 0);
    assert.equal(humanMeetingKindEdge(0.6, -0.9), 0);
  });
});
