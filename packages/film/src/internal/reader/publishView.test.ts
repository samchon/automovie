import type { IAutoMovieFilmView } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { eventFact } from "./eventFact";
import { publishView } from "./publishView";

test("keeps the owned motion read while detaching the shared camera and shot tables", (): void => {
  const view: IAutoMovieFilmView = {
    shotId: "one", shotSecond: 1,
    performance: { performers: [], filmSecond: 4, shapes: [], flights: [], inHand: [], effects: [], groupContacts: [] },
    environment: null, draws: [], lighting: null, flames: [], practicalSurfaces: [], surfaceGraphics: [], fonts: [],
    camera: { position: { x: 0, y: 1, z: 5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 20 },
    focus: 5, focusPoint: null,
    lens: { sensorWidth: 40, sensorHeight: 40, shiftX: 0, shiftY: 0, focalLength: 20, near: 1, far: 20 },
    settings: { aperture: 2, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
    pupilDiameter: 10, exposure: 1 / (1.2 * 4 * 48),
  };
  const output: IAutoMovieFilmView = publishView(view, 0.5);
  assert.equal(output.performance, view.performance);
  assert.notEqual(output.camera.position, view.camera.position);
  assert.notEqual(output.settings, view.settings);
  assert.equal(view.shotSecond, 1);
  assert.equal(output.shotSecond, 0.5);
  const source = { performance: view.performance, environment: null };
  assert.ok(eventFact(source, { kind: "distance", operator: "==", value: 5, tolerance: 0,
    from: { kind: "point", position: { x: 0, y: 0, z: 0 } },
    to: { kind: "point", position: { x: 3, y: 4, z: 0 } } }).holds);
});
