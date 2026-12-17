import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { SceneTrack } from "../scenes/SceneTrack";
import { certifyTrackClearance } from "./certifyTrackClearance";

/**
 * A foot one metre from the hips while the hips turn half a turn about +Y in
 * one second: both keys lie on the X axis, the chord runs through the origin
 * and the arc through (0, 0, -1) at its middle.
 */
const TRACK: SceneTrack.ITrack = {
  fps: 1,
  frames: 2,
  orders: [["hips", "leftFoot"]],
  figures: [{ bones: [{ bone: "hips", parent: null }, { bone: "leftFoot", parent: "hips" }] }],
  values: new Int16Array([
    0, 0, 0, 0, 0, 0, 32767, 1000, 0, 0, 0, 0, 0, 32767,
    0, 0, 0, 0, 32767, 0, 0, -1000, 0, 0, 0, 32767, 0, 0,
  ]),
};

const FOOT: IAutoMoviePhysicalShape = {
  kind: "sphere",
  id: "foot",
  material: "skin",
  radius: 0.05,
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

const SEGMENTS: IAutoMovieMotionHumanColliders.ISegment[] = [
  { bone: "leftFoot", offset: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, shapes: [FOOT] },
];

function place(bones: IAutoMovieResolvedBones): IAutoMovieMotionHumanColliders.IPlaced[] {
  const foot = bones[AutoMovieCoreBoneIndex.leftFoot]!;
  return [{ bone: "leftFoot", pose: { position: foot.worldPosition, rotation: foot.worldRotation }, shapes: [FOOT] }];
}

/** A 0.2 m cube centred at a point on the floor plane. */
function cube(x: number, z: number): certifyTrackClearance.IObstacle {
  return {
    subject: "cube",
    shapes: [{
      kind: "box",
      id: "cube",
      material: "wood",
      halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
    pose: { position: { x, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

function certify(obstacle: certifyTrackClearance.IObstacle, finest?: number): certifyTrackClearance.IResult {
  return certifyTrackClearance.certify({
    track: TRACK,
    group: 0,
    segments: SEGMENTS,
    place,
    obstacles: [obstacle],
    allowance: 0.002,
    ...(finest === undefined ? {} : { finest }),
  });
}

describe("certifyTrackClearance", () => {
  test("refutes the arc through a cube that both keys and the chord clear", () => {
    const result = certify(cube(0, -1));
    assert.equal(result.intervals, 1);
    assert.equal(result.uncertified.length, 0);
    assert.equal(result.penetrations.length, 1);
    const [witness] = result.penetrations;
    // At half time the foot's centre is the cube's centre: 0.1 m inside its
    // faces, less the sphere's 0.05 m radius.
    nclose(witness!.time, 0.5, 1e-9);
    nclose(witness!.distance, -0.15, 2e-3);
  });

  test("never clears what key samples alone cannot bound", () => {
    // With one piece only the keys are read, each 1.1 m from the cube; the
    // chord travel and its remainder still reach it, so nothing is cleared.
    const result = certify(cube(0, -1), 1);
    assert.equal(result.penetrations.length, 0);
    assert.equal(result.uncertified.length, 1);
    assert.ok(result.uncertified[0]!.bound < -0.002);
  });

  test("clears a cube on the chord the arc never reaches", () => {
    // The playback arc, not the chord, is what a page draws: no collider
    // comes within reading distance of the cube.
    const result = certify(cube(0, 0));
    assert.equal(result.penetrations.length, 0);
    assert.equal(result.uncertified.length, 0);
    assert.equal(result.least, null);
  });

  test("clears an arc that passes five centimetres outside a cube", () => {
    // The face nearest the arc lies at z = -1.1; the sphere's surface at its
    // middle lies at z = -1.05.
    const result = certify(cube(0, -1.2));
    assert.equal(result.penetrations.length, 0);
    assert.equal(result.uncertified.length, 0);
    assert.ok(result.least !== null);
    nclose(result.least.distance, 0.05, 2e-3);
  });
});
