import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCollectPhysicalSupports } from "@automovie/interface";

import { knownPhysicalSupportCollector } from "./knownPhysicalSupportCollector";

describe("knownPhysicalSupportCollector", () => {
  const samples = [{ carrier: "left", point: { x: 1, y: 0, z: 2 } }] as unknown as IAutoMovieCollectPhysicalSupports.IPoint[];

  test("knows a sample of the same carrier at the same floor point, at any height", () => {
    assert.equal(knownPhysicalSupportCollector(samples, { x: 1, y: 5, z: 2 }, "left"), true);
  });

  test("does not know another carrier or another floor point", () => {
    assert.equal(knownPhysicalSupportCollector(samples, { x: 1, y: 0, z: 2 }, "right"), false);
    assert.equal(knownPhysicalSupportCollector(samples, { x: 1, y: 0, z: 2.5 }, "left"), false);
  });
});
