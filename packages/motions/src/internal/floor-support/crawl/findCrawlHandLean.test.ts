import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_BALANCE_TOLERANCE } from "../../balance-authoring/HUMAN_BALANCE_TOLERANCE";
import { findCrawlHandLean } from "./findCrawlHandLean";

describe("findCrawlHandLean", () => {
  test("leaves a reachable wrist alone and declines an unreachable one", () => {
    assert.equal(findCrawlHandLean(() => -0.01, 0.6), 0);
    assert.equal(findCrawlHandLean(() => 0.01, 0.6), null);
  });

  test("checks the measured wrist gap even after the angular bracket closes", () => {
    const gap = (p: number): number => 0.6 * Math.cos(p * Math.PI / 180) - 0.59;
    const lean: number | null = findCrawlHandLean(gap, 0.6);
    assert.ok(lean !== null && Math.abs(gap(lean)) <= HUMAN_BALANCE_TOLERANCE);
    assert.equal(findCrawlHandLean((p) => p < 75 ? 0.02 : -0.02, 0.6), null);
  });

  test("reaches the wrists before the shoulders swing beyond them", () => {
    const gap = (p: number): number => 0.6 * (1 - Math.cos((p - 60) * Math.PI / 180)) - 0.01;
    const lean: number | null = findCrawlHandLean(gap, 0.6, 60);
    assert.ok(lean !== null && lean < 60 && Math.abs(gap(lean)) <= HUMAN_BALANCE_TOLERANCE);
  });
});
