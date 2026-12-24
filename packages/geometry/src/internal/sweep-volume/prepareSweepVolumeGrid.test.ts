import type { IAutoMovieSweep } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compileSweep } from "../mesh-sweep/compileSweep";
import type { ISweepVolumeGrid } from "./ISweepVolumeGrid";
import { prepareSweepVolumeGrid } from "./prepareSweepVolumeGrid";

const square = (half: number): IAutoMovieSweep.IStation["section"] => ({ type: "polygon", points: [
  { x: -half, y: -half }, { x: half, y: -half }, { x: half, y: half }, { x: -half, y: half },
] });

/** A square bar 2 m long whose half width grows from 1 m, with a square bore. */
const bar = (end: number, bore: number): IAutoMovieSweep => ({
  spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }], normal: { x: 1, y: 0, z: 0 } },
  stations: [[0, 1], [1, end]].map(([at, half]) => ({ at: at!, section: square(half!), holes: [square(bore)] })),
  correspondence: "parameter",
});

test("a sweep by parameter has the area that its loops enclose, less its bores", (): void => {
  // Every reading of a polygon falls on its sides, and with a multiple of four on its corners too.
  const { volume, steps, directions } = prepareSweepVolumeGrid(compileSweep(bar(1, 0.5)), 1e-9);
  assert.ok(Math.abs(volume - 2 * (4 - 1)) <= 6e-9, `${volume}`);
  assert.deepEqual([steps, directions], [8, 8]);
});

test("divides a sweep further for a smaller deviation, and stays within it", (): void => {
  // The integral of (2 + 2u)² over 2 m is 56 / 3, less a bore of 2 m by 1 m².
  const exact: number = 56 / 3 - 2;
  const surface = compileSweep(bar(2, 0.5));
  const [rough, near]: readonly ISweepVolumeGrid[] = [1e-2, 1e-5].map((share) => prepareSweepVolumeGrid(surface, share));
  assert.ok(near!.steps > rough!.steps);
  assert.ok(Math.abs(rough!.volume - exact) <= 1e-2 * exact);
  assert.ok(Math.abs(near!.volume - exact) <= 1e-5 * exact);
  assert.throws(() => prepareSweepVolumeGrid(surface, 0), /permitted deviation above 0/);
});
