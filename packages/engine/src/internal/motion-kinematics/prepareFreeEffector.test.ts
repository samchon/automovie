import type { IAutoMovieJointAxes, IAutoMovieQuaternion } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareFreeEffector } from "./prepareFreeEffector";

const basis: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
const read = prepareFreeEffector(
  { chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" } },
  { basis: () => basis, bone: () => undefined } as never,
);
const rested = {
  upper: { worldRotation: identity },
  lowerRotation: identity,
  effectorBaseRotation: identity,
} as never;

describe("prepareFreeEffector", () => {
  test("reads the requested rotation itself under a straight chain at rest", () => {
    const free = read(AutoMovieEngineQuaternion.prepareAxisAngle(basis.abduction)(20), rested)({ upper: identity, lower: identity });
    assert.ok(nclose(free.pose.abduction!, 20, 1e-9) && nclose(free.pose.flexion!, 0, 1e-9));
    assert.equal(free.pose.bone, "rightHand");
    assert.ok(nclose(free.charts[0].abduction!, 20, 1e-9));
  });

  test("reads the end joint against the mid joint's bend", () => {
    const bent = { upper: identity, lower: AutoMovieEngineQuaternion.prepareAxisAngle(basis.flexion)(30) };
    const free = read(identity, rested)(bent);
    assert.ok(nclose(free.pose.flexion!, -30, 1e-9) && nclose(free.pose.abduction!, 0, 1e-9));
  });

  test("removes the end joint's fixed rest rotation", () => {
    const base = AutoMovieEngineQuaternion.prepareAxisAngle(basis.flexion)(15);
    const turned = { upper: { worldRotation: identity }, lowerRotation: identity, effectorBaseRotation: base } as never;
    const free = read(base, turned)({ upper: identity, lower: identity });
    assert.ok(nclose(free.pose.flexion!, 0, 1e-9));
  });
});
