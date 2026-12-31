import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanMound } from "./IHumanMound";
import { drapeHumanBust } from "./drapeHumanBust";
import { raiseHumanBust } from "./raiseHumanBust";

type Point = AutoMovieVector3Tuple;

// A tapered rib wall of known position. A level reslice cannot turn
// back in height, regardless of how much its bearings are broadened.
function chest(height: number, half: number = 30) {
  const mound: IHumanMound = { direction: 55, height, half, place: 1, fold: 1, upper: 2 };
  const frame = (station: number): IHumanRigFrame => ({
    origin: [0, 40 * station, 0], side: [1, 0, 0], front: [0, 0, 1], along: [0, 1, 0],
  });
  const bust = (station: number, turn: number): number => raiseHumanBust(0, mound, turn, station - 1);
  const at = (station: number, turn: number): Point => {
    const angle: number = turn * Math.PI / 180;
    const radius: number = 100 + 8 * station + bust(station, turn);
    return [radius * AutoMovieGeometryMath.cos(angle), 40 * station, radius * AutoMovieGeometryMath.sin(angle)];
  };
  return { mound, frame, bust, at };
}

test("the observed lower pole descent keeps the same attachment and apex", () => {
  const tube = chest(40);
  for (const sag of [0, 5, 10]) {
    const draped = drapeHumanBust({ ...tube, mound: { ...tube.mound, sag } });
    assert.deepEqual(draped(0, 55), tube.at(0, 55));
    assert.deepEqual(draped(1, 55), tube.at(1, 55));
    assert.ok(Math.abs(draped(0.4, 55)[1] - (16 - sag)) < 1e-9);
  }
});

test.each([0, 5, 40, 65])("the local fold keeps both tapes at %i mm projection", (height) => {
  const tube = chest(height);
  const local = drapeHumanBust(tube);
  const meridians = drapeHumanBust(tube, [42, 55, 75]);
  for (const turn of [0, 25, 42, 55, 75, 90, 125, 270]) {
    for (const station of [0.1, 0.5, 0.85])
      assert.deepEqual(meridians(station, turn), local(station, turn));
    for (const station of [-0.1, 0, 1, 1.5]) assert.deepEqual(local(station, turn), tube.at(station, turn));
    for (const station of [1e-6, 1 - 1e-6]) {
      const original = tube.at(station, turn);
      local(station, turn).forEach((x, axis) => assert.ok(Math.abs(x - original[axis]!) < 1e-8));
    }
  }
  let descents = 0;
  let previous = 0;
  let previousDepth = 0;
  for (let i = 1; i <= 100; ++i) {
    const station = i / 100;
    const [x, y, z] = local(station, 55);
    const other = local(station, 125);
    assert.ok(Math.abs(x + other[0]) < 1e-9 && Math.abs(z - other[2]) < 1e-9 && y === other[1]);
    assert.ok(y > 0 && y <= 40);
    const depth = AutoMovieGeometryMath.hypot(x, z) - 100 - y / 5;
    assert.ok(depth >= previousDepth - 1e-9);
    previousDepth = depth;
    if (y < previous) ++descents;
    previous = y;
  }
  assert.equal(descents > 0, height >= 40);
});

test("a broader radial base and a local rib frame change independent coordinates", () => {
  const control = chest(45);
  const broad = chest(45, 35);
  const local = drapeHumanBust(control);
  const wider = drapeHumanBust(broad);
  assert.equal(control.at(0.25, 55)[1], broad.at(0.25, 55)[1]);
  assert.ok(local(0.25, 55)[1] < local(0.1, 55)[1]);
  assert.ok(wider(0.25, 55)[1] < wider(0.1, 55)[1]);
  assert.deepEqual(local(0.5, 23), control.at(0.5, 23));
  assert.notDeepEqual(wider(0.9, 23), broad.at(0.9, 23));
  assert.equal(local(0.5, 90)[0], control.at(0.5, 90)[0]);
});
