import type { IAutoMovieResolvedPart, IAutoMovieResolvedPose, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { turnBy } from "../test/trial/turnBy";
import type { IHung } from "./IHung";
import { goAlong } from "./goAlong";

const { sweep } = AutoMovieKinematicsTreeSweep;
/** An arm of 0.5 m along Z that turns about Y, and a block below its tip. */
const HANGS: IAutoMovieRigidTransform = { ...TRIAL_ORIGIN, position: { x: 0, y: -0.04, z: 0.5 } };
const { staging, pose: HUNG } = stateBodies({
  bodies: [
    { rig: createReachRig("arm", ["y"], 0.5, 0), fixed: true },
    { rig: createBlockRig({ id: "block", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.2, sites: [] }), place: HANGS },
  ],
  statements: [],
});
const ROOT: readonly IAutoMovieResolvedPart.IUnknown[] = [{ body: 1, root: true, coordinates: new Int32Array() }];
const hangs = (from: IAutoMovieResolvedPose): readonly IHung[] => [{ body: 1, on: { body: 0, link: 1 }, from }];
const stand = (turn: number, root: IAutoMovieRigidTransform): IAutoMovieResolvedPose => ({
  bodies: HUNG.bodies.map((one) => (one.body === 0 ? { ...one, values: Float64Array.of(turn) } : { ...one, root })),
});
const isAt = ({ bodies }: IAutoMovieResolvedPose, place: IAutoMovieRigidTransform): void => {
  const { position, rotation } = bodies[1]!.root;
  for (const axis of ["x", "y", "z"] as const) assert.ok(Math.abs(position[axis] - place.position[axis]) < 1e-12, JSON.stringify(position));
  for (const axis of ["x", "y", "z", "w"] as const) assert.ok(Math.abs(rotation[axis] - place.rotation[axis]) < 1e-12, JSON.stringify(rotation));
};

test("a thing goes with the link that bears it, turned as it hung there", (): void => {
  isAt(goAlong(staging, sweep, stand(90, HANGS), ROOT, hangs(HUNG)), { position: { x: 0.5, y: -0.04, z: 0 }, rotation: turnBy("y", 90) });
});

test("a thing goes back to where it hung last from a place that no longer counts", (): void => {
  const away: IAutoMovieRigidTransform = { ...TRIAL_ORIGIN, position: { x: 2, y: 1, z: -3 } };
  isAt(goAlong(staging, sweep, stand(0, away), ROOT, hangs(HUNG)), HANGS);
  isAt(goAlong(staging, sweep, stand(90, away), ROOT, hangs(HUNG)), { position: { x: 0.5, y: -0.04, z: 0 }, rotation: turnBy("y", 90) });
});

test("nothing is placed again where the bearer stays or the root is not searched alone", (): void => {
  const turned: IAutoMovieResolvedPose = stand(90, HANGS);
  assert.equal(goAlong(staging, sweep, HUNG, ROOT, hangs(HUNG)), HUNG);
  assert.equal(goAlong(staging, sweep, turned, ROOT, hangs(turned)), turned);
  for (const unknowns of [[], [{ ...ROOT[0]!, root: false }], [{ ...ROOT[0]!, coordinates: Int32Array.of(0) }]])
    assert.equal(goAlong(staging, sweep, turned, unknowns, hangs(HUNG)), turned);
});
