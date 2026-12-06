import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareQuadrupedFootingClearance } from "./prepareQuadrupedFootingClearance";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const UNIT = { x: 1, y: 1, z: 1 };

function ball(x: number, y: number): IAutoMovieModelPart {
  return {
    id: "ball",
    name: null,
    geometry: { type: "primitive", shape: { type: "sphere", radius: 0.25 } },
    material: null,
    attachedBone: null,
    transform: { translation: { x, y, z: 0 }, rotation: IDENTITY, scale: UNIT },
  };
}

const SHEET: IAutoMovieModelPart = {
  id: "sheet",
  name: null,
  geometry: { type: "primitive", shape: { type: "plane", width: 1, depth: 1 } },
  material: null,
  attachedBone: null,
  transform: { translation: { x: 0, y: -5, z: 0 }, rotation: IDENTITY, scale: UNIT },
};

const SOURCE = { parts: [ball(0, 1), SHEET], convexCells: new Map(), spans: [] };

const LEVEL: AutoMovieArchetypeQuadrupedFooting.IPlane = {
  id: "bed",
  origin: { x: 0, y: 0, z: 0 },
  x: [-1, 1],
  z: [-1, 1],
  slope: { x: 0, z: 0 },
};

const STILL: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: IDENTITY,
  scale: UNIT,
};

function lift(
  plane: AutoMovieArchetypeQuadrupedFooting.IPlane,
  part: IAutoMovieModelPart,
  placement: IAutoMovieTransform = STILL,
): number {
  return prepareQuadrupedFootingClearance({ planes: [plane] }, SOURCE)(
    { parts: [part, SHEET], convexCells: new Map() },
    placement,
  );
}

describe("prepareQuadrupedFootingClearance", (): void => {
  test("lifts a solid that dips into a level bed by its depth, and not one above it", (): void => {
    assert.ok(Math.abs(lift(LEVEL, ball(0, 0.2)) - 0.05) <= 1e-12);
    assert.equal(lift(LEVEL, ball(0, 0.3)), 0);
  });

  test("reads the solid where the placement puts it", (): void => {
    const raised: IAutoMovieTransform = { ...STILL, translation: { x: 0, y: 0.1, z: 0 } };
    assert.ok(Math.abs(lift(LEVEL, ball(0, 0.1), raised) - 0.05) <= 1e-12);
    const aside: IAutoMovieTransform = { ...STILL, translation: { x: 2, y: 0, z: 0 } };
    assert.equal(lift(LEVEL, ball(0, 0.1), aside), 0);
  });

  test("ignores a solid wholly beside the plane's patch", (): void => {
    // Its nearest side lies at x = 1, the patch's edge.
    assert.equal(lift(LEVEL, ball(1.25, 0.1)), 0);
    assert.ok(lift(LEVEL, ball(1.2, 0.1)) > 0);
  });

  test("lifts a solid off a sloped bed until it touches the slope", (): void => {
    // A rise of 0.5 per metre along X: the plane's unit normal is
    // (-0.5, 1, 0) / sqrt(1.25), and a sphere centred 0.1 above the origin
    // touches it once its centre stands 0.25 * sqrt(1.25) above.
    const slope: AutoMovieArchetypeQuadrupedFooting.IPlane = { ...LEVEL, slope: { x: 0.5, z: 0 } };
    assert.ok(Math.abs(lift(slope, ball(0, 0.1)) - (0.25 * Math.sqrt(1.25) - 0.1)) <= 1e-12);
  });

  test("refuses an unposed solid", (): void => {
    assert.throws(() => lift(LEVEL, { ...ball(0, 0.2), transform: null }), /posed solid ball/);
  });
});
