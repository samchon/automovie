import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMeasuringScene } from "./IMeasuringScene";
import { readTwist } from "./readTwist";

/** A body with one coordinate, whose root shifts along x and turns about z. */
const bodyPose = (rate: number): IAutoMovieResolvedPose.IBody =>
  ({
    body: 0,
    velocity: { linear: { x: 2, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 90 } },
    rates: [rate],
  }) as unknown as IAutoMovieResolvedPose.IBody;

/** Rows of a mass, three by the seven freedoms: each row reads its own shift and the joint. */
const massRows = (): Float64Array => {
  const moves = new Float64Array(3 * 7);
  moves[7 * 0 + 0] = 1;
  moves[7 * 1 + 1] = 1;
  moves[7 * 2 + 2] = 1;
  moves[7 * 0 + 6] = 3;
  return moves;
};

describe("readTwist", () => {
  test("sums the rates of every freedom that is no unknown", () => {
    // x: 2 * 1 from the root, and 5 * 3 from the joint.
    assert.deepEqual([...readTwist(undefined, massRows(), 3, bodyPose(5), undefined)], [17, 0, 0]);
    const own: IMeasuringScene.IColumns = { body: 0, first: 0, freedoms: Int32Array.of(6) };
    assert.deepEqual([...readTwist(undefined, massRows(), 3, bodyPose(5), own)], [2, 0, 0]);
    const masked: IMeasuringScene.IColumns = { ...own, freeMask: Uint8Array.of(0, 0, 0, 0, 0, 0, 1) };
    assert.deepEqual([...readTwist(undefined, massRows(), 3, bodyPose(5), masked)], [2, 0, 0]);
  });

  test("reads the turns of a link in radians", () => {
    const moves = new Float64Array(6 * 7);
    moves[7 * 5 + 5] = 1;
    // The root turns 90 degrees a second about z, and its row is in degrees.
    const twist = readTwist(undefined, moves, 6, bodyPose(0), undefined);
    assert.ok(Math.abs(twist[5]! - Math.PI / 2) < 1e-12);
  });

  test("keeps the sums of one sweep until the pose or the unknowns change", () => {
    const twists: NonNullable<IMeasuringScene["twists"]> = new Map();
    const moves = massRows();
    const pose = bodyPose(5);
    const first = readTwist(twists, moves, 3, pose, undefined);
    assert.equal(readTwist(twists, moves, 3, pose, undefined), first);
    assert.deepEqual([...readTwist(twists, moves, 3, bodyPose(1), undefined)], [5, 0, 0]);
    const own: IMeasuringScene.IColumns = { body: 0, first: 0, freedoms: Int32Array.of(6) };
    assert.deepEqual([...readTwist(twists, moves, 3, pose, own)], [2, 0, 0]);
    // Another sweep holds its own sums.
    assert.notEqual(readTwist(new Map(), moves, 3, pose, own), readTwist(twists, moves, 3, pose, own));
  });
});
