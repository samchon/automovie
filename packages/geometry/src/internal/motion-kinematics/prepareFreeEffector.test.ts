import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointAxes,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareFreeEffector } from "./prepareFreeEffector";

const basis: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const identity: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
const upperBone: IAutoMovieResolvedBone = {
  bone: "rightUpperArm",
  localRotation: identity,
  worldPosition: { x: 0, y: 0, z: 0 },
  worldRotation: identity,
};
const read = prepareFreeEffector(
  { chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" } },
  { basis: () => basis, bone: () => undefined },
);
const rested: Pick<IAutoMoviePreparedChainPlant, "upper" | "lowerRotation" | "effectorBaseRotation"> = {
  upper: upperBone,
  lowerRotation: identity,
  effectorBaseRotation: identity,
};

describe("prepareFreeEffector", () => {
  test("reads the requested rotation itself under a straight chain at rest", () => {
    const free = read(AutoMovieGeometryQuaternion.prepareAxisAngle(basis.abduction)(20), rested)({ upper: identity, lower: identity });
    assert.ok(nclose(free.pose.abduction!, 20, 1e-9) && nclose(free.pose.flexion!, 0, 1e-9));
    assert.equal(free.pose.bone, "rightHand");
    assert.ok(nclose(free.charts[0].abduction!, 20, 1e-9));
  });

  test("reads the end joint against the mid joint's bend", () => {
    const bent = { upper: identity, lower: AutoMovieGeometryQuaternion.prepareAxisAngle(basis.flexion)(30) };
    const free = read(identity, rested)(bent);
    assert.ok(nclose(free.pose.flexion!, -30, 1e-9) && nclose(free.pose.abduction!, 0, 1e-9));
  });

  test("removes the end joint's fixed rest rotation", () => {
    const base = AutoMovieGeometryQuaternion.prepareAxisAngle(basis.flexion)(15);
    const turned: Pick<IAutoMoviePreparedChainPlant, "upper" | "lowerRotation" | "effectorBaseRotation"> = {
      upper: upperBone,
      lowerRotation: identity,
      effectorBaseRotation: base,
    };
    const free = read(base, turned)({ upper: identity, lower: identity });
    assert.ok(nclose(free.pose.flexion!, 0, 1e-9));
  });
});
