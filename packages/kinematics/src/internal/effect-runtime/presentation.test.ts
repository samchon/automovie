import type { IAutoMovieFluidDomain, IAutoMovieFluidFeature } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { presentation } from "./presentation";

/** A walled dam of two cells with ten steps of a tenth of a second. */
const dam: IAutoMovieFluidDomain = {
  version: 1, id: "dam", units: "meter",
  grid: { columns: 2, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: { fixedStepDuration: 0.1, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 10 },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0, 0], depth: [1, 0], solid: [false, false], sources: [], drains: [], emitters: [],
};

function read(domain: IAutoMovieFluidDomain, mode: IAutoMovieFluidFeature["mode"], time: number) {
  const prepared = presentation.fluid({ feature: { id: "pool", environment: "house", space: "court", domain: "dam", mode, boundaries: [], material: null }, domain });
  assert.ok(prepared.success);
  const { success, value, warnings = [] } = prepared.value.read({ time });
  assert.ok(success && value);
  return { step: value.state.step, told: warnings.map(({ kind, severity }) => [kind, severity]) };
}

test("a fluid stands at its last step from there on, and that is told", (): void => {
  const told = [["uncalculated", "warning"]];
  assert.deepEqual(read(dam, "simulated", 1), { step: 10, told: [] });
  assert.deepEqual(read(dam, "simulated", 5), { step: 10, told });
  // Eleven of the greatest inflow outgrow every number in the first tenth of a second.
  const sources: IAutoMovieFluidDomain["sources"] = Array.from({ length: 11 }, (_, index) => ({ id: `surge-${index}`, column: 0, row: 0, flowRate: Number.MAX_VALUE, start: 0, end: null }));
  assert.deepEqual(read({ ...dam, sources }, "simulated", 0.5), { step: 0, told });
});

test("a fluid that never moves is known at every second", (): void => {
  assert.deepEqual(read(dam, "static", 5), { step: 0, told: [] });
});
