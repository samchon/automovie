import type {
  IAutoMovieJointLimitRotation,
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { chainPrepareReach } from "./chainPrepareReach";

// The solver's residual bound and its iteration budget, metres and passes.
const TOLERANCE: number = 1e-4;
const ITERATIONS: number = 256;
const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const parent: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: identity,
};
// A leg standing straight down, 1 m to its sole, and a target 0.1 m nearer
// on the same line.
const target: IAutoMovieVector3 = { x: 0, y: -0.9, z: 0 };
const knee: IAutoMovieVector3 = { x: 0, y: -0.45, z: 1 };
const range = { min: -170, max: 170 };
const limits: readonly [string, IAutoMovieJointLimitRotation][] = [
  ["free", { type: "free" }],
  [
    "clinical boxes of 170 degrees",
    {
      type: "clinical",
      constraint: { flexion: range, abduction: range, twist: range },
    },
  ],
  ["a 175 degree cone", { type: "cone", swing: 175, twist: { min: -180, max: 180 } }],
];

function reach(
  limit: IAutoMovieJointLimitRotation,
  pole?: IAutoMovieVector3,
): number {
  const chain: IAutoMovieMotionChain.ILink[] = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: -0.45, z: 0 },
    { x: 0, y: -0.45, z: 0 },
  ].map(
    (position: IAutoMovieVector3, i: number): IAutoMovieMotionChain.ILink => ({
      link: `link-${i}`,
      rest: { position, rotation: identity },
      limit,
    }),
  );
  return chainPrepareReach({
    chain,
    point: { x: 0, y: -0.1, z: 0 },
    solver: { type: "fabrik", iterations: ITERATIONS, tolerance: TOLERANCE },
  })({
    parent,
    target,
    base: [identity, identity, identity],
    ...(pole === undefined ? {} : { pole }),
  }).residual;
}

describe("chainPrepareReach", () => {
  for (const [name, limit] of limits) {
    test(`bends a straight chain toward its pole onto a nearer target under ${name}`, () => {
      const residual: number = reach(limit, knee);
      assert.ok(residual <= TOLERANCE, `${residual}`);
    });

    test(`names no bend plane without a pole and stays at rest under ${name}`, () => {
      assert.ok(Math.abs(reach(limit) - 0.1) <= 1e-12);
    });
  }
});
