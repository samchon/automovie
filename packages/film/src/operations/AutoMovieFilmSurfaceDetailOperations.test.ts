import type { IAutoMovieSurfaceDetail as Detail } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmSurfaceDetailOperations } from "../index";

const LEVELS: readonly Detail.ILevel[] = [
  { id: "high", drift: 0 },
  { id: "medium", drift: 0.005 },
  { id: "low", drift: 0.03 },
];

const SETTINGS: Detail = {
  pixels: 1,
  lookahead: 0.25,
  promotions: 4,
  demotion: { seconds: 0.5, share: 0.5 },
};

describe("AutoMovieFilmSurfaceDetailOperations.plan", (): void => {
  test("selects detail levels across unrelated cameras, sphere sizes and level tables", (): void => {
    const wideCamera: Detail.ICamera = {
      camera: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      fovY: 90,
      aspect: 16 / 9,
      near: 0.1,
      far: 500,
      height: 1000,
    };
    const teleCamera: Detail.ICamera = {
      camera: { position: { x: 5, y: 2, z: 10 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      fovY: 30,
      aspect: 1,
      near: 0.5,
      far: 2000,
      height: 2000,
    };

    const nearPlan = AutoMovieFilmSurfaceDetailOperations.plan(SETTINGS, {
      camera: wideCamera,
      items: [
        { id: "near-small", levels: LEVELS, sphere: { center: { x: 0, y: 0, z: -2 }, radius: 0.5 } },
        { id: "far-large", levels: LEVELS, sphere: { center: { x: 0, y: 0, z: -40 }, radius: 5 } },
        { id: "single", levels: [{ id: "only", drift: 0 }], sphere: { center: { x: 0, y: 0, z: -80 }, radius: 2 } },
      ],
      previous: null,
      elapsed: 0,
    });
    assert.equal(nearPlan.items[0]!.level, 0);
    assert.equal(nearPlan.items[1]!.level, 2);
    assert.equal(nearPlan.items[2]!.level, 0);

    // Narrower telephoto camera at higher resolution requires finer detail at the same distance.
    const telePlan = AutoMovieFilmSurfaceDetailOperations.plan(SETTINGS, {
      camera: teleCamera,
      items: [
        { id: "prop", levels: LEVELS, sphere: { center: { x: 5, y: 2, z: -15 }, radius: 1 } },
      ],
      previous: null,
      elapsed: 0,
    });
    assert.ok(telePlan.items[0]!.level < 2);
    assert.ok(telePlan.items[0]!.visible);
  });
});
