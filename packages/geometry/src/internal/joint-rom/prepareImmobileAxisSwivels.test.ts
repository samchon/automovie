import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

import { prepareImmobileAxisSwivels } from "./prepareImmobileAxisSwivels";

const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -10, max: 10 },
  abduction: { min: -10, max: 10 },
  twist: { min: -30, max: 30 },
};

// A swivel turns the joint about the default twist axis, +y.
function yaw(angle: number): IAutoMovieQuaternion {
  return { x: 0, y: Math.sin((angle * Math.PI) / 360), z: 0, w: Math.cos((angle * Math.PI) / 360) };
}

describe("prepareImmobileAxisSwivels", () => {
  test("returns the swivels that align the immobile twist with rest, 0 and 180", () => {
    const aligned = prepareImmobileAxisSwivels({ basis: DEFAULT_JOINT_AXES, constraint: { ...BOX, twist: null } })(yaw);
    assert.ok(aligned !== null);
    assert.deepEqual(aligned.map((angle: number): number => Math.round(angle)).sort((a: number, b: number): number => a - b), [0, 180]);
  });

  test("has no aligned swivels on an unconstrained joint", () => {
    assert.equal(prepareImmobileAxisSwivels({ basis: DEFAULT_JOINT_AXES, constraint: null })(yaw), null);
  });
});
