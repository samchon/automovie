import type { IAutoMovieFormationLayout, IAutoMovieFormationPlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFormationSlotPosition } from "./prepareFormationSlotPosition";

// Two files 2 m apart about the anchor; the column puts slot 1 3 m ahead.
const LINE: IAutoMovieFormationLayout = { kind: "line", files: 2, ranks: 1, spacing: { lateral: 2, depth: 1 } };
const COLUMN: IAutoMovieFormationLayout = { kind: "column", files: 1, ranks: 2, spacing: { lateral: 1, depth: 3 } };
const FORMATION: IAutoMovieFormationPlacement = {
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
