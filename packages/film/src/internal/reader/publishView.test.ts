import type { IAutoMovieFilmView, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { postMotion } from "../test/staged/postMotion";
import { publishView } from "./publishView";

test("detaches the shared camera and shot tables, and hands on the motion as it is", (): void => {
  const motion: IAutoMovieStagedMotion = postMotion({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
  const view: IAutoMovieFilmView = {
    shotId: "one", shotSecond: 1,
    staged: { motion, sample: { second: 1, side: "right", bodies: [], relations: new Int32Array(0) } },
    environment: null, draws: [], lighting: null, flames: [], practicalSurfaces: [], surfaceGraphics: [], fonts: [],
    camera: { position: { x: 0, y: 1, z: 5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 20 },
    focus: 5, focusPoint: null,
    lens: { sensorWidth: 40, sensorHeight: 40, shiftX: 0, shiftY: 0, focalLength: 20, near: 1, far: 20 },
    settings: { aperture: 2, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
    pupilDiameter: 10, exposure: 1 / (1.2 * 4 * 48),
  };
  const output: IAutoMovieFilmView = publishView(view, 0.5);
  assert.equal(output.staged, view.staged);
  // What stands in the scene is lent, however large it is.
  for (const key of ["draws", "flames", "practicalSurfaces", "surfaceGraphics", "fonts"] as const) assert.equal(output[key], view[key]);
  assert.notEqual(output.camera.position, view.camera.position);
  assert.notEqual(output.settings, view.settings);
  assert.equal(view.shotSecond, 1);
  assert.equal(output.shotSecond, 0.5);
});
