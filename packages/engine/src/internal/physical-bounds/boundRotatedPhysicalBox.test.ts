import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { boundRotatedPhysicalBox } from "./boundRotatedPhysicalBox";
import { preparePhysicalShapeBoundsFromFrame } from "./preparePhysicalShapeBoundsFromFrame";

describe("boundRotatedPhysicalBox", () => {
  it("permutes box spans under a 120-degree turn about the cube diagonal", () => {
    assert.deepEqual(boundRotatedPhysicalBox(CENTRE, CYCLE, HALF), {
      min: { x: 2, y: 18, z: 26 },
      max: { x: 18, y: 22, z: 34 },
    });
  });

  it("preserves the lower and upper signed zeros for a point box", () => {
    const result = boundRotatedPhysicalBox(
      { x: -0, y: -0, z: -0 },
      CYCLE,
      { x: 0, y: 0, z: 0 },
    );
    assert.deepEqual(result, {
      min: { x: -0, y: -0, z: -0 },
      max: { x: 0, y: 0, z: 0 },
    });
  });

  it("serves the prepared shape-frame box query without copying its local extents", () => {
    const half: IAutoMovieVector3 = { ...HALF };
    const box: IAutoMoviePhysicalShapeBox = {
      id: "box",
      kind: "box",
      material: "solid",
      transform: { position: CENTRE, rotation: CYCLE },
      halfExtents: half,
    };
    const read = preparePhysicalShapeBoundsFromFrame(box);
    half.x = 1;
    assert.deepEqual(read(CENTRE, CYCLE), {
      min: { x: 2, y: 19, z: 26 },
      max: { x: 18, y: 21, z: 34 },
    });
  });
});

const CENTRE: IAutoMovieVector3 = { x: 10, y: 20, z: 30 };
const HALF: IAutoMovieVector3 = { x: 2, y: 4, z: 8 };
const CYCLE: IAutoMovieQuaternion = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
