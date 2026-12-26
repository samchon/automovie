import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import type { ITimed } from "../leg-solving/ITimed";
import { acceptStaged } from "../test/acceptStaged";
import { prepareDeparture } from "./prepareDeparture";

const LEVEL = { x: 0, y: 0, z: 0, w: 1 };
const X = { x: 1, y: 0, z: 0 };
const TOLERANCE = { distance: 0.001, angle: 0.1, time: 0.001 } as const;

/** Where some coordinates of a rig end that leave their way by so many degrees. */
function heldAt(joints: readonly IAutoMovieRigJoint["motion"][], way: readonly number[], asked: Readonly<Record<number, number>>): readonly number[] {
  const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "body", links: ["base", ...joints.keys()].map((id) => ({ id: `${id}`, mass: null, solids: [] })),
    joints: joints.map((motion, at) => ({ id: `joint-${at}`, parent: at === 0 ? "base" : `${at - 1}`, child: `${at}`, frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: LEVEL }, motion })),
  } }));
  const values: Float64Array = Float64Array.from(way);
  const coordinates: readonly number[] = Object.keys(asked).map(Number);
  const { hold } = prepareDeparture(
    { staging: { tolerance: TOLERANCE }, bodies: [{ rig }] } as unknown as ITimed["staging"], [],
    { body: 0, interval: { start: 0, end: 1 }, coordinates, root: false, holder: -1, tied: [], follow: [] }, Int32Array.of(0),
    () => ({ pose: { bodies: [{ body: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: LEVEL }, velocity: null, values, rates: null }] }, places: new Float64Array(0) }),
  );
  const departures: Float64Array = Float64Array.from(coordinates, (one) => AutoMovieGeometryMath.radians(asked[one]!));
  hold(0.5, departures);
  coordinates.forEach((one, at) => (values[one]! += AutoMovieGeometryMath.degrees(departures[at]!)));
  return Array.from(values);
}

/** The swing of a ball by up to 40 degrees each way, and its twist. */
const range = { least: -40, most: 40 };
const ball: IAutoMovieRigJoint["motion"] = { type: "ball", axis: { x: 0, y: 1, z: 0 }, side: X, x: { range, rest: 0 }, y: { range, rest: 0 }, twist: { range, rest: 0 } };
const near = (value: number | undefined, expected: number, within: number): void => assert.ok(Math.abs(value! - expected) <= within, `${value} is not ${expected}`);

test("a ball that leaves its way stays within the border of both of its values", (): void => {
  // With 30 of 40 degrees about one axis, the ellipse leaves the other one 40 sqrt(1 - 0.75^2).
  const [x, y] = heldAt([ball], [30, 0, 0], { 1: 40 });
  near(x, 30, 1e-9);
  near(y, 26.458, 0.002);
  assert.ok(y! <= 40 * Math.sqrt(1 - 0.75 ** 2));
  // Both values go back together, so the ball keeps the side to which it goes.
  const both = heldAt([ball], [0, 0, 0], { 0: 40, 1: 40 });
  near(both[0], 40 * Math.SQRT1_2, 0.002);
  near(both[1], 40 * Math.SQRT1_2, 0.002);
});

test("a departure within the joints keeps every bit, and what the way has beyond them goes no farther out", (): void => {
  near(heldAt([ball], [10, -5, 0], { 0: 12, 1: 7, 2: 20 })[1], 2, 1e-12);
  // The way itself has the ball at 1.5 of its border.
  assert.deepEqual(heldAt([ball], [60, 0, 0], { 0: 5 }), [60, 0, 0]);
  near(heldAt([ball], [60, 0, 0], { 0: -30 })[0], 30, 1e-12);
});

test("a range that depends on another joint is that of the pose to which both go", (): void => {
  const turn = (id: string, more: object): IAutoMovieRigJoint["motion"] => ({ type: "axes", axes: [{ id, motion: "turn", direction: X, range: { least: -170, most: 170 }, rest: 0, ...more }] });
  const hinges = [
    turn("leader", {}),
    turn("other", { range: { least: -50, most: 50 }, rangeBy: { coordinate: { of: "joint-0" }, rows: [{ at: 0, least: -10, most: 10 }, { at: 90, least: -50, most: 50 }] } }),
  ];
  const [leader, other] = heldAt(hinges, [90, 0], { 0: -90, 1: 45 });
  near(leader, 0, 1e-9);
  near(other, 10, 1e-9);
  near(heldAt(hinges, [90, 0], { 1: 45 })[1], 45, 1e-9);
});
