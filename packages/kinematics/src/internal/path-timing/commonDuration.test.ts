import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { commonDuration } from "./commonDuration";
import type { IDurationDomain } from "./IDurationDomain";

test("synchronize across overlapping holes and preserve their endpoints", () => {
  const domains: IDurationDomain[] = [
    { minimum: 0, blocked: [[4, 8], [2, 5]] },
    { minimum: 3, blocked: [[8, 12]] },
  ];
  for (const order of [domains, domains.slice().reverse()]) {
    const result: ReturnType<typeof commonDuration> = commonDuration(order);
    assert.ok(result.success && nclose(result.value, 8, 0));
    const pinned: ReturnType<typeof commonDuration> = commonDuration([
      ...order, { minimum: 4, maximum: 4 },
    ]);
    assert.ok(!pinned.success && pinned.type === "timing");
  }
  const left: ReturnType<typeof commonDuration> = commonDuration([
    domains[0], { minimum: 2, maximum: 2 },
  ]);
  assert.ok(left.success && nclose(left.value, 2, 0));
  const phase: ReturnType<typeof commonDuration> = commonDuration(domains, "phase");
  assert.ok(!phase.success && phase.type === "service");
  assert.ok(!commonDuration([{ minimum: 0, blocked: [[1, NaN]] }]).success);
});

test("removing a member removes its blocked times from the next agreement", () => {
  const active: IDurationDomain = { minimum: 2 };
  const other: IDurationDomain = { minimum: 1, blocked: [[1, 3]] };
  const together: ReturnType<typeof commonDuration> = commonDuration([active, other]);
  const alone: ReturnType<typeof commonDuration> = commonDuration([active]);
  assert.ok(together.success && nclose(together.value, 3, 0));
  assert.ok(alone.success && nclose(alone.value, 2, 0));
});
