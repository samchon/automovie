import type {
  IAutoMovieFilmView,
  IAutoMovieSceneMedium,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { mediumTransmittance } from "../lighting/mediumTransmittance";
import { prepareSceneMedia } from "../lighting/prepareSceneMedia";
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

test("carries the media of its second", (): void => {
  const motion: IAutoMovieStagedMotion = postMotion({ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 });
  const sceneMedia: readonly IAutoMovieSceneMedium[] = [
    {
      id: "harbour-fog",
      optics: { type: "visibility", meters: 100, albedo: 0.9 },
      anisotropy: 0.4,
      amount: [
        { at: 0, value: 0 },
        { at: 1, value: 1 },
      ],
    },
    {
      id: "ground-mist",
      optics: { type: "coefficients", scattering: 0.5, absorption: 0.1 },
      anisotropy: 0.2,
      shape: { type: "layer", baseHeight: 0, scaleHeight: 0.5 },
    },
    {
      id: "car-smoke",
      optics: { type: "coefficients", scattering: 0.2, absorption: 0.05 },
      anisotropy: 0.3,
      shape: {
        type: "ellipsoid",
        center: { x: 0, y: 0.8, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        radii: { x: 1.5, y: 0.8, z: 2.0 },
      },
      carrier: "car",
    },
  ];

  const readCarrier = (bodyId: string, seconds: number) =>
    bodyId === "car"
      ? {
          position: { x: seconds * 4, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        }
      : null;

  // At second = 1: visibility=100m fog has transmittance exp(-3.912) = 0.0200 at 100 m!
  const atOne = prepareSceneMedia({ media: sceneMedia, seconds: 1, readCarrier });
  assert.equal(atOne.findings.length, 0);
  assert.equal(atOne.media.length, 3);
  const [fogAtOne, mistAtOne, smokeAtOne] = atOne.media;

  const t100: number = mediumTransmittance(
    [fogAtOne!],
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: -1 },
    100,
  );
  assert.ok(Math.abs(t100 - 0.02) < 1e-4, `visibility 100m transmittance ${t100}`);

  // Semigroup law: transmittance over a + b equals product over a and b!
  const t30: number = mediumTransmittance([fogAtOne!], { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }, 30);
  const t70: number = mediumTransmittance([fogAtOne!], { x: 0, y: 1, z: -30 }, { x: 0, y: 0, z: -1 }, 70);
  assert.ok(Math.abs(t100 - t30 * t70) < 1e-12);

  // Ground layer (baseHeight=0, scaleHeight=0.5m): at y=1m density share is exp(-2) = 0.1353!
  const tLayerY0: number = mediumTransmittance([mistAtOne!], { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 1);
  const tLayerY1: number = mediumTransmittance([mistAtOne!], { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, 1);
  const densityRatio: number = Math.log(tLayerY1) / Math.log(tLayerY0);
  assert.ok(Math.abs(densityRatio - 0.1353352832) < 1e-4, `layer density share at 1m ${densityRatio}`);

  // Tilted ray semigroup check through the exponential height layer!
  const diag = { x: 0, y: 0.6, z: -0.8 };
  const tDiagFull: number = mediumTransmittance([mistAtOne!], { x: 0, y: 0, z: 0 }, diag, 5);
  const tDiagA: number = mediumTransmittance([mistAtOne!], { x: 0, y: 0, z: 0 }, diag, 2);
  const tDiagB: number = mediumTransmittance([mistAtOne!], { x: 0, y: 1.2, z: -1.6 }, diag, 3);
  assert.ok(Math.abs(tDiagFull - tDiagA * tDiagB) < 1e-12);

  // Carried ellipsoid follows the car frame at t = 1 (x = 4 m) and t = 0.5 (x = 2 m).
  assert.deepEqual(smokeAtOne!.within?.center, { x: 4, y: 0.8, z: 0 });
  const atHalf = prepareSceneMedia({ media: sceneMedia, seconds: 0.5, readCarrier });
  assert.deepEqual(atHalf.media[2]!.within?.center, { x: 2, y: 0.8, z: 0 });
  // Amount at t = 0.5 is 0.5 -> half extinction compared to t = 1.
  assert.ok(Math.abs(atHalf.media[0]!.scattering - fogAtOne!.scattering * 0.5) < 1e-12);

  // Clear air (amount = 0) yields empty media list so Render starts no medium pass.
  const clearAir = prepareSceneMedia({
    media: [{ id: "off", optics: { type: "visibility", meters: 50 }, anisotropy: 0, amount: 0 }],
    seconds: 0,
  });
  assert.equal(clearAir.media.length, 0);

  // View published at second = 1 carries the resolved media of its second!
  const view: IAutoMovieFilmView = {
    shotId: "harbour",
    shotSecond: 1,
    staged: { motion, sample: { second: 1, side: "right", bodies: [], relations: new Int32Array(0) } },
    environment: null,
    draws: [],
    lighting: null,
    media: atOne.media,
    flames: [],
    practicalSurfaces: [],
    surfaceGraphics: [],
    fonts: [],
    camera: { position: { x: 0, y: 1, z: 5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 120 },
    focus: 5,
    focusPoint: null,
    lens: { sensorWidth: 40, sensorHeight: 40, shiftX: 0, shiftY: 0, focalLength: 20, near: 1, far: 120 },
    settings: { aperture: 2, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
    pupilDiameter: 10,
    exposure: 1 / (1.2 * 4 * 48),
  };
  const published: IAutoMovieFilmView = publishView(view, 1);
  assert.strictEqual(published.media, atOne.media);
  assert.equal(published.media?.length, 3);
});
