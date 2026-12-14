import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { BEARING } from "./BEARING";
import type { ISurface } from "./ISurface";
import { holds } from "./holds";
import { StepPlantsFixture } from "../../test/motions/StepPlantsFixture";

const SURFACE: ISurface = {
  origin: { x: 1, y: 0.5, z: 1 },
  rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30),
  width: 0.8,
  depth: 1.6,
};

/** A local surface point placed in the world. */
function world(point: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    SURFACE.origin,
    AutoMovieCoreQuaternion.rotateVector(SURFACE.rotation, point),
  );
}

describe("holds", () => {
  test("bears points within its extent and its bearing height", () => {
    for (const point of [
      { x: 0, y: 0, z: 0 },
      { x: 0.39, y: BEARING * 0.9, z: -0.79 },
      { x: -0.39, y: -BEARING * 0.9, z: 0.79 },
    ] satisfies IAutoMovieVector3[])
      assert.equal(holds(SURFACE, world(point)), true);
  });

  test("bears nothing past an edge or beyond its bearing height", () => {
    for (const point of [
      { x: 0.41, y: 0, z: 0 },
      { x: 0, y: 0, z: -0.81 },
      { x: 0, y: BEARING * 1.1, z: 0 },
      { x: 0, y: -BEARING * 1.1, z: 0 },
    ] satisfies IAutoMovieVector3[])
      assert.equal(holds(SURFACE, world(point)), false);
  });

  test("bears a point within the quarter-turned tread's extent and bearing height", () => {
    const { TREAD } = StepPlantsFixture;
    assert.equal(holds(TREAD, { x: 1.5, y: 0.25, z: 0.1 }), true);
    // 0.15 m above the face, then 0.3 m across a 0.4 m wide face.
    assert.equal(holds(TREAD, { x: 1.5, y: 0.35, z: 0.1 }), false);
    assert.equal(holds(TREAD, { x: 1.5, y: 0.25, z: 0.3 }), false);
  });

  test("bears any point at its height on an unbounded face", () => {
    const { TREAD } = StepPlantsFixture;
    assert.equal(holds({ ...TREAD, width: Infinity, depth: Infinity }, { x: 50, y: 0.2, z: -40 }), true);
  });
});
