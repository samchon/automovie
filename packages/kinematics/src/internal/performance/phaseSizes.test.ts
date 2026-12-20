import assert from "node:assert/strict";
import { test } from "vitest";

import type { IClockFacts } from "./IClockFacts";
import { phaseSizes } from "./phaseSizes";

test("a role uses its own leg segments and drops overridden body dependencies", () => {
  const facts: IClockFacts = { stations: [], measures: [
    { actor: "lead", name: "thigh", value: 0.5 },
    { actor: "partner", name: "thigh", value: 0.375 },
    { actor: "partner", name: "shank", value: 0.5 },
    { actor: "partner", name: "hipHeight", value: 1 },
  ] };
  const scaled = { type: "scaled", reference: 1, duration: 1 } as const;
  assert.deepEqual(phaseSizes({ performer: "partner", facts }, { phases: [
    { name: "step", length: { type: "part", share: 0.5, of: { ...scaled, by: "legLength" } } },
    { name: "hold", length: { ...scaled, by: "hipHeight" } },
  ] }, { hold: 0 }), { sizes: { legLength: 0.875 } });
});
