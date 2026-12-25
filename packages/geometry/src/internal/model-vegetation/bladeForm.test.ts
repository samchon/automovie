import type { IAutoMovieModelShapeBlade } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bladeForm } from "./bladeForm";

const petal: IAutoMovieModelShapeBlade = { type: "blade", length: 1, rows: 1, bend: 90,
  widths: [{ at: 0, width: 0.1 }, { at: 1, width: 0.1 }] };

test("a quarter-turn midrib keeps its arc length", (): void => {
  const { geometry, oneSided } = bladeForm(petal);
  assert.ok(geometry.type === "mesh");
  const tip = geometry.mesh.positions.slice(-3);
  assert.ok(Math.abs(tip[1]! - 2 / Math.PI) < 1e-14);
  assert.ok(Math.abs(tip[2]! + 2 / Math.PI) < 1e-14);
  assert.equal(oneSided, 0.1);
});

test("zero area, missing rows and too many of them refuse before emission", (): void => {
  assert.throws(() => bladeForm({ ...petal, widths: [{ at: 0, width: 0 }, { at: 1, width: 0 }] }));
  assert.throws(() => bladeForm({ ...petal, rows: 0 }));
  assert.throws(() => bladeForm({ ...petal, crossed: true, rows: 1_200_000_000 }), /vertex count/);
});

test("crossed blades retain off-grid corners, share each on-grid row once and count their area once", (): void => {
  const { geometry, oneSided } = bladeForm({ ...petal, rows: 2, crossed: true,
    widths: [{ at: 0, width: 0 }, { at: 0.25, width: 0.1 }, { at: 0.5, width: 0.2 }, { at: 1, width: 0 }] });
  assert.ok(geometry.type === "mesh");
  assert.equal(geometry.mesh.positions.length, 2 * 6 * 3);
  assert.equal(geometry.mesh.indices!.length, 2 * 4 * 3);
  assert.ok(Math.abs(oneSided! - (0.0125 + 0.0375 + 0.05)) < 1e-15);
});
