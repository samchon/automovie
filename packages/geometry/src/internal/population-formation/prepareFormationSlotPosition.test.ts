import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePopulationLayout, IAutoMoviePopulationPlacement } from "@automovie/interface";

import { prepareFormationSlotPosition } from "./prepareFormationSlotPosition";

// Two files 2 m apart about the anchor; the column puts slot 1 3 m ahead.
const LINE: IAutoMoviePopulationLayout = { kind: "grid", rows: 1, columns: 2, spacing: { x: 2, z: 1 } };
const COLUMN: IAutoMoviePopulationLayout = { kind: "grid", order: "columns", rows: 2, columns: 1, spacing: { x: 1, z: 3 } };
const FORMATION: IAutoMoviePopulationPlacement = {
  id: "unit",
  count: 2,
  layout: LINE,
  seed: 1,
  anchor: { x: 10, y: 2, z: 0 },
  facingDeg: 0,
};

describe("prepareFormationSlotPosition", () => {
  test("places each slot on its layout about the anchor", () => {
    const position = prepareFormationSlotPosition(FORMATION);
    assert.deepEqual(position(0), { x: 9, y: 2, z: 0 });
    assert.deepEqual(position(1), { x: 11, y: 2, z: 0 });
  });

  test("moves a slot along a reform toward the new layout", () => {
    const position = prepareFormationSlotPosition(FORMATION);
    assert.deepEqual(position(1, { layout: COLUMN, progress: 0.5 }), { x: 10.5, y: 2, z: 1.5 });
    assert.deepEqual(position(1, null), { x: 11, y: 2, z: 0 });
  });

  test("lifts a slot by the ground's relief from the anchor", () => {
    const position = prepareFormationSlotPosition({
      ...FORMATION,
      ground: [
        {
          id: "ramp",
          polygon: [{ x: 0, z: -10 }, { x: 20, z: -10 }, { x: 20, z: 10 }, { x: 0, z: 10 }],
          height: { kind: "plane", originHeight: 0, slopeX: 0.5, slopeZ: 0 },
          walkable: true,
        },
      ],
    });
    assert.deepEqual(position(1), { x: 11, y: 2.5, z: 0 });
    assert.deepEqual(position(0), { x: 9, y: 1.5, z: 0 });
  });
});
