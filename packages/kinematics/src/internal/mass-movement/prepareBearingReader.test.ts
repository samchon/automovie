import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassLoad } from "./IMassLoad";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";

test("fixed contacts change frame only for forces across or against gravity", (): void => {
  const gravity: Vector = { x: 0, y: -9.81, z: 0 };
  const normal: Vector = V.normalize({ x: 0.2, y: 1, z: 0 });
  const floor: AutoMovieKinematicsMassSupport.IContact = {
    relation: 0,
    normal,
    corners: [
      { x: -1, y: 0.2, z: -1 },
      { x: 1, y: -0.2, z: -1 },
      { x: 1, y: -0.2, z: 1 },
      { x: -1, y: 0.2, z: 1 },
    ],
    friction: 0.6,
    pull: null,
    most: null,
    share: null,
    force: null,
    habit: null,
  };
  let turns: number = 0;
  const reader = prepareBearingReader(
    [{ ...floor, get normal(): Vector { ++turns; return normal; } }],
    gravity,
    1e-3,
    prepareBoundedSupportSolver(),
  );
  const loads: readonly IMassLoad[] = [
    { force: { x: 0, y: 20, z: 0 }, moment: { x: 0, y: 1, z: 0 } },
    { force: { x: 1, y: 20, z: 0 }, moment: { x: 0, y: -2, z: 0 } },
    { force: { x: 1, y: -1, z: 0 }, moment: { x: 0, y: 1, z: 0 } },
  ];
  const outside: Vector = { x: 3, y: 0.4, z: 0.5 };
  const expected = loads.map((load) =>
    prepareBearingReader([floor], gravity, 1e-3).read(load, outside),
  );
  for (const index of [1, 0, 2, 0, 1, 1]) {
    const before: number = turns;
    const result = reader.read(loads[index]!, outside, false);
    assert.deepEqual(result, expected[index]);
    assert.ok(result.success && result.value < 0);
    if (index === 2) assert.ok(turns > before);
    else assert.equal(turns, before);
  }
});
