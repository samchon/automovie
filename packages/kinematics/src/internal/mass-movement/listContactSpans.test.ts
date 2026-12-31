import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { partArm } from "../test/partArm";
import { listContactSpans } from "./listContactSpans";
import { takeRelationSide } from "./takeRelationSide";

describe("The spans of a contact side", (): void => {
  test.each([[2, 6], [6, 2]])("a side on a link that comes off is as fast as the body at %d m/s before and as the link at %d m/s after", (root, link) => {
    const { staging, pieces, frame } = partArm(root, link);
    const spans = listContactSpans(staging, pieces, { start: 0, end: 1 }, acceptStaged(takeRelationSide(staging, frame)));
    assert.deepEqual(spans.map(({ stretch }) => stretch), [{ start: 0, end: 0.5 }, { start: 0.5, end: 1 }]);
    for (const [index, speed] of [root, link].entries()) {
      const { stretch, remainder } = spans[index]!;
      const rates = remainder?.(stretch.start, stretch.end);
      assert.ok(rates);
      assert.ok(Math.abs(rates.place[1]! - speed) < 1e-9, `${rates.place[1]} against ${speed} m/s`);
    }
  });
});
