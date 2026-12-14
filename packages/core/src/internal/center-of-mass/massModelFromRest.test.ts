import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalProfile, IAutoMoviePhysicalSegment } from "@automovie/interface";

import { massModelFromRest } from "./massModelFromRest";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const half: number = Math.SQRT1_2;
const segment = (bone: string, mass: number, position = { x: 0, y: 1, z: 0 }): IAutoMoviePhysicalSegment => ({
  bone,
  neutral: { position, rotation: IDENTITY },
  mass,
  centerOfMass: { x: 0, y: 0.1, z: 0 },
  inertia: { x: 1, y: 2, z: 3 },
  inertiaRotation: IDENTITY,
  shapes: [],
});
const profile = (segments: IAutoMoviePhysicalSegment[]): IAutoMoviePhysicalProfile => ({
  id: "rig",
  mass: 1,
  centerOfMass: { x: 0, y: 0, z: 0 },
  segments,
  joints: [],
  materials: [],
  provenance: "synthetic unit fixture",
});

describe("massModelFromRest", (): void => {
  test("stores each centre in its rest bone's frame", (): void => {
    // The hips stand at y = 1 turned a quarter about +y; the centre lies 0.1 above them.
    const model = massModelFromRest(profile([segment("hips", 4)]), [
      { bone: "hips", localRotation: IDENTITY, worldPosition: { x: 0, y: 1, z: 0 }, worldRotation: { x: 0, y: half, z: 0, w: half } },
    ]);
    assert.equal(model.mass, 4);
    const point = model.segments[0]!.point;
    assert.ok(Math.abs(point.x) <= 1e-15 && Math.abs(point.y - 0.1) <= 1e-15 && Math.abs(point.z) <= 1e-15);
    // The principal axes are carried into the bone frame by the inverse turn.
    const axes = model.segments[0]!.axes;
    assert.ok(Math.abs(axes.y + half) <= 1e-15 && Math.abs(axes.w - half) <= 1e-15);
  });

  test("sums the segment masses", (): void => {
    const rest = [{ bone: "hips" as const, localRotation: IDENTITY, worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: IDENTITY }];
    assert.equal(massModelFromRest(profile([segment("hips", 1.5), segment("hips", 2.5)]), rest).mass, 4);
  });

  test("refuses a segment on a missing bone and a massless body", (): void => {
    const rest = [{ bone: "hips" as const, localRotation: IDENTITY, worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: IDENTITY }];
    assert.throws((): unknown => massModelFromRest(profile([segment("head", 1)]), rest), /needs the rig bone head/);
    assert.throws((): unknown => massModelFromRest(profile([segment("hips", 0)]), rest), /positive total mass/);
  });
});
