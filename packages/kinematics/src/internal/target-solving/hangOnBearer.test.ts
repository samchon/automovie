import type { IAutoMovieResolvedPose, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { acceptStaged } from "../test/acceptStaged";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { turnBy } from "../test/trial/turnBy";
import type { IApproachPlan } from "./IApproachPlan";
import { hangOnBearer } from "./hangOnBearer";
import { hangWays } from "./hangWays";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const { sweep } = AutoMovieKinematicsTreeSweep;
/** An arm of 0.5 m along Z that turns about Y, and a block below its tip. */
const { staging, pose: HUNG } = stateBodies({
  bodies: [
    { rig: createReachRig("arm", ["y"], 0.5, 0), fixed: true },
    { rig: createBlockRig({ id: "block", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.2, sites: [] }), place: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.04, z: 0.5 } } },
  ],
  statements: [],
});
/** The arm turned to X with some degrees per second, and the block somewhere. */
const stand = (rate: number | null, root: IAutoMovieRigidTransform, velocity: IAutoMovieResolvedPose.IBody["velocity"]): IAutoMovieResolvedPose => ({
  bodies: HUNG.bodies.map((one) => (one.body === 0
    ? { ...one, values: Float64Array.of(90), velocity: rate === null ? null : { linear: ZERO, angular: ZERO }, rates: rate === null ? null : Float64Array.of(rate) }
    : { ...one, root, velocity })),
});
const BELOW: IAutoMovieRigidTransform = { position: { x: 0.5, y: -0.04, z: 0 }, rotation: turnBy("y", 90) };
const see = (pose: IAutoMovieResolvedPose): IAutoMovieResolvedPose.IBody =>
  acceptStaged(hangOnBearer(staging, sweep, pose, 1, { body: 0, link: 1 }))!;
const isNear = (a: object, b: object): void => {
  for (const [name, value] of Object.entries(b)) assert.ok(Math.abs((a as Record<string, number>)[name]! - value) < 1e-9, JSON.stringify([a, b]));
};

test("what goes round with a link stands still on it", (): void => {
  // At 0.5 m from the axis 60 deg/s are pi / 6 m/s, towards -Z where the arm points along +X.
  const { root, velocity } = see(stand(60, BELOW, { linear: { x: 0, y: 0, z: -Math.PI / 6 }, angular: { x: 0, y: 60, z: 0 } }));
  isNear(root.position, { x: 0, y: -0.04, z: 0.5 });
  isNear(root.rotation, { x: 0, y: 0, z: 0, w: 1 });
  isNear(velocity!.linear, ZERO);
  isNear(velocity!.angular, ZERO);
});

test("what turns and slides on a link does so in the axes of the link", (): void => {
  // 0.1 m/s along +X in the world are 0.1 m/s along the arm.
  const { velocity } = see(stand(0, BELOW, { linear: { x: 0.1, y: 0, z: 0 }, angular: { x: 20, y: 0, z: 0 } }));
  isNear(velocity!.linear, { x: 0, y: 0, z: 0.1 });
  isNear(velocity!.angular, { x: 0, y: 0, z: 20 });
});

test("a body has no speed on a link when one of both has none, and no place without the other one", (): void => {
  for (const pose of [stand(null, BELOW, { linear: ZERO, angular: ZERO }), stand(60, BELOW, null)]) {
    const { root, velocity } = see(pose);
    isNear(root.position, { x: 0, y: -0.04, z: 0.5 });
    assert.equal(velocity, null);
  }
  for (const body of [0, 1])
    assert.equal(acceptStaged(hangOnBearer(staging, sweep, { bodies: HUNG.bodies.filter((one) => one.body !== body) }, 1, { body: 0, link: 1 })), null);
});

test("one missing intermediate bearer puts the whole approach in the world", () => {
  const plan: IApproachPlan = {
    body: 1, freedom: "root", start: 0, until: 2, paced: null, stands: false,
    hangs: { from: 0, on: { body: 0, link: 1 } },
    meets: [{ target: 1, statement: 3, isBeginStated: false, beside: [],
      time: { begin: 0, peak: 0.5, share: 1, stop: null } }],
  };
  const turned = stand(null, BELOW, null);
  const missing = { bodies: turned.bodies.filter(({ body }) => body === 1) };
  const targets = [HUNG, turned].map((pose, second) => ({
    second, knot: { second, pose, asked: [], parts: [] },
  }));
  const lay = (pose: IAutoMovieResolvedPose) => hangWays(
    { staging, passes: { sweepTree: sweep } }, targets, [plan], [
      { target: 1, statement: 3, second: 0, pose: missing },
      { target: 1, statement: 3, second: 0.5, pose },
      { target: 1, statement: 4, second: 0.75, pose: missing },
    ], new Map([["1:3", [0, 1]], ["1:4", [2]]]),
  );
  const local = acceptStaged(lay(turned)).get(plan)!;
  assert.deepEqual([...local.through.keys()], [1]);
  for (const one of [local.from, local.through.get(1)!, local.at.get(1)!])
    isNear(one.root.position, { x: 0, y: -0.04, z: 0.5 });
  assert.equal(acceptStaged(lay(missing)).size, 0);
  const broken = lay({ bodies: turned.bodies.map((one) =>
    (one.body === 0 ? { ...one, values: new Float64Array(0) } : one)) });
  assert.equal(broken.success, false);
  if (!broken.success) {
    assert.ok(broken.errors.length > 0);
    assert.equal(broken.errors[0]!.kind, "missing");
    assert.deepEqual(broken.errors[0]!.segments, ["bodies", 0]);
    assert.equal(broken.errors[0]!.value, 0);
  }
});
