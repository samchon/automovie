import { nclose } from "@automovie/config";
import type { IAutoMovieFilmView, IAutoMovieResolvedCamera } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmCamera } from "../index";

const lens = { near: 1, far: 64, focalLength: 16, sensorWidth: 32, sensorHeight: 16, shiftX: 0, shiftY: 0 };
const projection = { near: 1, far: 64, left: -1, right: 1, bottom: -0.5, top: 0.5 };
const rotation = { x: 0, y: 0, z: 0, w: 1 };

/** Identity or half turns and dyadic positions keep every coordinate exact. */
function checkFrame(actual: IAutoMovieResolvedCamera | null, expected: IAutoMovieResolvedCamera): void {
  assert.ok(actual);
  for (const key of ["x", "y", "z"] as const) {
    assert.ok(nclose(actual.position[key], expected.position[key], 0));
    assert.ok(nclose(actual.rotation[key], expected.rotation[key], 0));
  }
  assert.ok(nclose(actual.rotation.w, expected.rotation.w, 0));
}

function checkGate(actual: IAutoMovieFilmView.IProjection | null, expected: IAutoMovieFilmView.IProjection): void {
  assert.ok(actual);
  for (const edge of ["near", "far", "left", "right", "top", "bottom"] as const)
    assert.ok(nclose(actual[edge], expected[edge], 0), edge);
}

test("camera projection keeps the sensor window when the near and focal distances cancel", (): void => {
  for (const scale of [1, 1e-310]) {
    const actual = AutoMovieFilmCamera.projection({ ...lens, near: scale, focalLength: scale });
    checkGate(actual, { near: scale, far: 64, left: -16, right: 16, bottom: -8, top: 8 });
  }
});

test("camera exposure preserves the gain when the squared aperture is outside binary64", (): void => {
  for (const scale of [1, 1e200, 1e-200]) {
    const settings = { aperture: scale, iso: scale, shutter: scale, circleOfConfusion: 0.03 };
    const result = AutoMovieFilmCamera.exposure({ settings, focalLength: scale });
    assert.ok(result);
    assert.equal(result.pupilDiameter, 1);
    // ISO and shutter each cancel one factor of the aperture.
    assert.ok(Math.abs(120 * result.exposure - 1) <= 4 * Number.EPSILON);
  }
});

test("camera framing cannot claim to enclose a group extending beyond the far plane", (): void => {
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation };
  const frame = { type: "frame", parent: null, origin, aim: null } as const;
  for (const width of [1, 2, 16, 128, 256]) {
    const points = [-width / 2, width / 2].map((x) => ({ x, y: 0, z: 0 }));
    const result = AutoMovieFilmCamera.frame({ ...frame, group: { projection, points } });
    // At this orientation the frustum is twice its depth in width.
    if (width > 2 * projection.far || width < 2 * projection.near) assert.equal(result, null);
    else assert.equal(result?.position.z, width / 2);
  }
});

test("camera projection scales the shifted sensor at the near plane and rejects a collapsed interval", (): void => {
  checkGate(AutoMovieFilmCamera.projection(lens), projection);
  checkGate(AutoMovieFilmCamera.projection({
    ...lens, near: 2, focalLength: 32, sensorWidth: 16, sensorHeight: 32, shiftX: -4, shiftY: 8,
  }), { near: 2, far: 64, left: -0.75, right: 0.25, bottom: -0.5, top: 1.5 });
  for (const invalid of [{ near: 0 }, { far: 1 }, { sensorWidth: 0 }, { focalLength: -1 }])
    assert.equal(AutoMovieFilmCamera.projection({ ...lens, ...invalid }), null);
  assert.equal(AutoMovieFilmCamera.projection({ ...lens, far: Infinity })?.far, Infinity);
});

test("camera exposure uses independent ISO, shutter, aperture and focal length", (): void => {
  const settings = { aperture: 2, iso: 100, shutter: 1 / 50, circleOfConfusion: 0.03 };
  const first = AutoMovieFilmCamera.exposure({ settings, focalLength: 50 });
  const second = AutoMovieFilmCamera.exposure({
    settings: { ...settings, iso: 400, shutter: 1 / 100, aperture: 4 }, focalLength: 24,
  });
  assert.ok(first && nclose(first.pupilDiameter, 25, 0) && nclose(first.exposure, 1 / 240, 0));
  assert.ok(second && nclose(second.pupilDiameter, 6, 0) && nclose(second.exposure, 1 / 480, 0));
  for (const invalid of [{ aperture: 0 }, { iso: -1 }, { shutter: 0 }, { circleOfConfusion: 0 }])
    assert.equal(AutoMovieFilmCamera.exposure({ settings: { ...settings, ...invalid }, focalLength: 50 }), null);
});

test("camera framing composes a parent transform and aims or encloses an independent group", (): void => {
  const origin = { position: { x: 1, y: 2, z: 3 }, rotation };
  const parent = { position: { x: 8, y: -4, z: 2 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  const frame = { type: "frame", parent: null, origin, aim: null, group: null } as const;
  checkFrame(AutoMovieFilmCamera.frame({ ...frame, parent }), {
    position: { x: 7, y: -2, z: -1 }, rotation: parent.rotation,
  });
  const aim = { track: { x: 0, y: 0, z: -1 }, up: null, point: { x: 1, y: 2, z: -4 } };
  checkFrame(AutoMovieFilmCamera.frame({ ...frame, aim }), origin);
  assert.equal(AutoMovieFilmCamera.frame({ ...frame, aim: { ...aim, point: origin.position } }), null);
  const group = { projection, points: [{ x: -4, y: 1, z: 0 }, { x: 6, y: 3, z: 0 }] };
  checkFrame(AutoMovieFilmCamera.frame({ ...frame, group }), {
    position: { x: 1, y: 2, z: 5 }, rotation,
  });
  assert.equal(AutoMovieFilmCamera.frame({ ...frame, group: { projection, points: [] } }), null);
});

test("camera framing preserves the single and paired region constraints and refuses absent extents", (): void => {
  const points = [{ x: 1, y: -1, z: 0 }, { x: 3, y: 1, z: 0 }] as const;
  const gate = { rotation, inverse: rotation, upper: 0.5, lower: -0.5, centre: 0 };
  const single = { type: "single", gate, points, projection } as const;
  checkFrame(AutoMovieFilmCamera.frame(single), {
    position: { x: 2, y: 0, z: 2 }, rotation,
  });
  assert.equal(AutoMovieFilmCamera.frame({ ...single, points: [points[0]] }), null);
  for (const scale of [0.5, 4]) {
    const moved = points.map(({ x, y, z }) => ({ x: x * scale + 7, y: y * scale - 3, z: z + 8 }));
    const expected = { position: { x: 2 * scale + 7, y: -3, z: 2 * scale + 8 }, rotation };
    checkFrame(AutoMovieFilmCamera.frame({ ...single, points: moved }), expected);
    checkFrame(AutoMovieFilmCamera.frame({ ...single, points: moved.reverse() }), expected);
  }

  const first = { x: -3, y: 1, z: 0 };
  const second = { x: 3, y: 1, z: 0 };
  const d = Math.SQRT1_2;
  const pair = {
    type: "pair", projection, points: [[first], [second]],
    gate: {
      rays: [{ x: -d, y: 0, z: -d }, { x: d, y: 0, z: -d }],
      up: { x: 0, y: 1, z: 0 }, angle: Math.PI / 2, theta: Math.PI / 2, phi: 0,
    },
  } as const;
  const result = AutoMovieFilmCamera.frame(pair);
  assert.ok(result);
  // The right triangle puts the eye above the midpoint in the XZ plane.
  // Use the same metre tolerance as the film's level horizon control.
  assert.ok(Math.abs(result.position.x) < 1e-12);
  assert.ok(Math.abs(result.position.y - 1) < 1e-12);
  assert.ok(Math.abs(result.position.z - 3) < 1e-12);
  assert.equal(AutoMovieFilmCamera.frame({ ...pair, points: [[first], [first]] }), null);
});
