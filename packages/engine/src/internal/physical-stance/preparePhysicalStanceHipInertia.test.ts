import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { preparePhysicalStanceHipInertia } from "./preparePhysicalStanceHipInertia";

describe("preparePhysicalStanceHipInertia", () => {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const segment = {
    bone: "trunk",
    neutral: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    mass: 2,
    centerOfMass: { x: 0, y: 0, z: 0 },
    inertia: { x: 1, y: 2, z: 3 },
    inertiaRotation: identity,
    shapes: [],
  };
  const body = (center: IAutoMovieVector3, rotation: IAutoMovieQuaternion = identity) =>
    ({ rotation: () => rotation, worldCom: () => center }) as unknown as AutoMovieEngineXpbdBody;
  const inertia = preparePhysicalStanceHipInertia({ segments: [segment] });
  const origin = { x: 0, y: 0, z: 0 };

  test("averages the moments about x and z through the centre by parallel axes", () => {
    // About x: 1 + 2 (1)^2; about z: 3 + 2 (1)^2.
    assert.equal(inertia([body({ x: 0, y: 1, z: 0 })], origin), 4);
    // An arm along x adds nothing about x: (1 + 0 + 3 + 2) / 2.
    assert.equal(inertia([body({ x: 1, y: 0, z: 0 })], origin), 3);
  });

  test("reads the principal moments in the body's turned axes", () => {
    // A quarter turn about x puts world z on the body's y: (1 + 2) / 2.
    const s = Math.SQRT1_2;
    const total = inertia([body(origin, { x: s, y: 0, z: 0, w: s })], origin);
    assert.ok(Math.abs(total - 1.5) < 1e-12);
  });

  test("skips segments without a body", () => {
    assert.equal(inertia([], origin), 0);
  });
});
