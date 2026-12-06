import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { preparePhysicalStanceSwingMomentum } from "./preparePhysicalStanceSwingMomentum";

describe("preparePhysicalStanceSwingMomentum", () => {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const segment = {
    bone: "link",
    neutral: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    mass: 2,
    centerOfMass: { x: 0, y: 0, z: 0 },
    inertia: { x: 1, y: 2, z: 3 },
    inertiaRotation: identity,
    shapes: [],
  };
  const body = (rotation: IAutoMovieQuaternion, spin: IAutoMovieVector3, at: IAutoMovieVector3, velocity: IAutoMovieVector3) =>
    ({ rotation: () => rotation, angvel: () => spin, worldCom: () => at, linvel: () => velocity }) as unknown as AutoMovieEngineXpbdBody;
  const momentum = preparePhysicalStanceSwingMomentum({ segments: [segment] });
  const origin = { x: 0, y: 0, z: 0 };
  const near = (actual: IAutoMovieVector3, expected: IAutoMovieVector3): void =>
    assert.ok(
      Math.abs(actual.x - expected.x) < 1e-12 && Math.abs(actual.y - expected.y) < 1e-12 && Math.abs(actual.z - expected.z) < 1e-12,
      JSON.stringify(actual),
    );

  test("sums the spin I w and the orbit m (c - centre) x v", () => {
    // I w = (1, 2, 3); 2 (0, 1, 0) x (1, 0, 0) = (0, 0, -2).
    near(momentum([body(identity, { x: 1, y: 1, z: 1 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 })], origin), { x: 1, y: 2, z: 1 });
  });

  test("reads the principal inertia in the body's turned axes", () => {
    // A quarter turn about z puts the body's y axis (2 kg m^2) on world x.
    const s = Math.SQRT1_2;
    near(momentum([body({ x: 0, y: 0, z: s, w: s }, { x: 1, y: 0, z: 0 }, origin, origin)], origin), { x: 2, y: 0, z: 0 });
  });

  test("skips segments without a body", () => {
    assert.deepEqual(momentum([], origin), { x: 0, y: 0, z: 0 });
  });
});
