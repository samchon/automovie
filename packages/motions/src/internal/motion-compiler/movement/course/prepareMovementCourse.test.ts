import {
  AutoMovieCoreGravity,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionCourse,
  IAutoMovieMotionCourseSail,
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementError } from "../MovementError";
import type { MovementResult } from "../MovementResult";
import { prepareMovementCourse } from "./prepareMovementCourse";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STEP: number = 1e-4;

describe("prepareMovementCourse", () => {
  test("a hop falls freely between stances and keeps its foot on the support", () => {
    const start: number = 3;
    const leg: number = 0.9;
    const root: IMovementRoot = value(prepare({
      type: "hop",
      start,
      mass: 60,
      stiffness: 20_000,
      leg,
      apex: 0.2,
      distance: 0,
      count: 2,
      origin: ZERO,
    }));
    const apex: number = cue(root, "apex");
    const sample: IAutoMovieMotionFrameSample = root.rate(apex)!;
    assert.ok(Math.abs(sample.velocity.y) < 1e-9);
    assert.ok(Math.abs(sample.acceleration.y + AutoMovieCoreGravity.STANDARD) < 1e-9);
    assert.ok(Math.abs(root.at(apex).position.y - leg - 0.2) < 1e-9);
    const stance: number = start + 0.05;
    const pressed: number = root.compression!.at(stance);
    assert.ok(pressed > 0 && pressed <= root.compression!.greatest);
    assert.ok(Math.abs(root.at(stance).position.y - (leg - pressed)) < 1e-9);
    assert.equal(root.span?.start, start);
  });

  test("a hop that travels refuses at its distance", () => {
    const refused: MovementError = finding(prepare({
      type: "hop",
      mass: 60,
      stiffness: 20_000,
      leg: 0.9,
      apex: 0.2,
      distance: 1,
      count: 2,
      origin: ZERO,
    }));
    assert.equal(refused.path, "$input.course.distance");
    assert.equal(refused.location?.subject, "craft");
  });

  test("an orbit given by its state passes through it and keeps its energy", () => {
    const mu: number = 3.986e14;
    const position: IAutoMovieVector3 = { x: 0, y: 0, z: 7e6 };
    const velocity: IAutoMovieVector3 = { x: 8000, y: 0, z: 0 };
    const root: IMovementRoot = value(prepare({
      type: "orbit",
      entry: { position, velocity },
      epoch: 5,
      mu,
    }));
    assert.ok(AutoMovieCoreVector3.distance(root.at(5).position, position) < 1);
    const energy = (t: number): number => {
      const { transform, velocity }: IAutoMovieMotionFrameSample = root.rate(t)!;
      return (
        AutoMovieCoreVector3.length(velocity) ** 2 / 2 -
        mu / AutoMovieCoreVector3.length(transform.position)
      );
    };
    const entered: number = 8000 ** 2 / 2 - mu / 7e6;
    for (const t of [5, 1000, 4000])
      assert.ok(Math.abs(energy(t) / entered - 1) < 1e-6);
  });

  test("both points of a car on a bend lie on its track", () => {
    const span: number = 2;
    const root: IMovementRoot = value(prepare({
      type: "path",
      path: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 10 },
          { x: 8, y: 0, z: 16 },
        ],
      },
      run: { start: 1, from: 3, to: 15, rate: 4, acceleration: 2, jerk: 4 },
      span,
    }));
    const { track, span: window }: IMovementRoot = root;
    const t: number = (window!.start + window!.end) / 2;
    const lead: IAutoMovieVector3 = track!.path.at(track!.head(t)).point;
    const trail: IAutoMovieVector3 = track!.path.at(track!.head(t) - span).point;
    const { position, rotation } = root.at(t);
    assert.ok(AutoMovieCoreVector3.distance(position, lead) < 1e-9);
    const ahead: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(lead, trail),
    );
    const forward: IAutoMovieVector3 = {
      x: 2 * (rotation.x * rotation.z + rotation.w * rotation.y),
      y: 2 * (rotation.y * rotation.z - rotation.w * rotation.x),
      z: 1 - 2 * (rotation.x ** 2 + rotation.y ** 2),
    };
    assert.ok(AutoMovieCoreVector3.distance(forward, ahead) < 1e-9);
    assert.deepEqual(root.instants.map(({ name }) => name), ["depart", "arrive"]);
  });

  test("marks are passed at their seconds, and an end off the track refuses", () => {
    const course = (last: number): IAutoMovieMotionCourse => ({
      type: "path",
      path: { points: [ZERO, { x: 0, y: 0, z: 10 }], join: "straight" },
      run: [
        { time: 0, distance: 1 },
        { time: 2, distance: 5 },
        { time: 3, distance: 5 },
        { time: 4, distance: last },
      ],
    });
    const root: IMovementRoot = value(prepare(course(9)));
    const z = (t: number): number => root.at(t).position.z;
    for (const [t, distance] of [[0, 1], [1, 3], [2, 5], [2.5, 5], [4, 9], [9, 9]] as const)
      assert.ok(Math.abs(z(t) - distance) < 1e-9);
    assert.equal(
      finding(prepare(course(11))).path,
      "$input.course.run[3].distance",
    );
  });

  test("a sailing turn keeps the hull's way continuous and crosses the boom once", () => {
    const root: IMovementRoot = value(prepare(SAILING));
    const { start, end } = SAILING.turn === undefined
      ? { start: 0, end: 0 }
      : { start: SAILING.turn.start, end: root.span!.end };
    const at = (t: number): IAutoMovieVector3 => root.at(t).position;
    for (const t of [start, end])
      assert.ok(AutoMovieCoreVector3.distance(at(t - STEP), at(t + STEP)) < 0.01);
    const crossing: number = cue(root, "boom crosses");
    assert.ok(Math.abs(root.boom!(crossing)) < 1e-6);
    assert.ok(root.boom!(start) * root.boom!(end) < 0);
  });

  test("a frame rate cannot change the way made good in a turn", () => {
    const root: IMovementRoot = value(prepare(SAILING));
    const t: number = root.span!.end - 0.5;
    const alone: IAutoMovieVector3 = root.at(t).position;
    for (let frame: number = 0; frame < 48; ++frame) root.at(frame / 7);
    assert.deepEqual(root.at(t).position, alone);
  });

  test("a heading into the wind refuses", () => {
    const { turn: _turn, ...steady }: IAutoMovieMotionCourseSail = SAILING;
    assert.equal(
      finding(prepare({ ...steady, heading: 180 })).path,
      "$input.course.heading",
    );
  });

  test("states without a method refuse instead of guessing one", () => {
    assert.equal(
      finding(prepare({
        type: "states",
        states: [
          { time: 0, position: ZERO },
          { time: 1, position: { x: 0, y: 0, z: 1 } },
        ],
      })).path,
      "$input.course.states",
    );
  });

  test("a powered landing meets the pad at its sink speed", () => {
    const root: IMovementRoot = value(prepare({
      type: "states",
      states: [
        { time: 0, position: { x: 0, y: 100, z: 0 }, velocity: { x: 0, y: -10, z: 0 } },
        { time: 15, position: ZERO, velocity: { x: 0, y: -1, z: 0 } },
      ],
      pull: { type: "uniform" },
      limits: { minimum: 0, maximum: 30, tilt: 45 },
    }));
    assert.ok(AutoMovieCoreVector3.length(root.at(15).position) < 1e-6);
    assert.ok(Math.abs(root.rate(15)!.velocity.y + 1) < 1e-6);
  });

  test("constant translation moves its fixed frame at the stated velocity", () => {
    const frame = {
      position: { x: 1, y: 0.5, z: 2 },
      rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        30,
      ),
    };
    const velocity: IAutoMovieVector3 = { x: 0.4, y: 0, z: -0.2 };
    const root: IMovementRoot = value(prepare({
      type: "translation",
      frame,
      velocity,
    }));
    assert.equal(root.span, null);
    assert.deepEqual(root.instants, []);
    // Positions by hand: the start frame plus 0.4 m/s along X and -0.2 m/s
    // along Z, the height unchanged.
    const expected: readonly [number, IAutoMovieVector3][] = [
      [-1, { x: 0.6, y: 0.5, z: 2.2 }],
      [0, { x: 1, y: 0.5, z: 2 }],
      [1, { x: 1.4, y: 0.5, z: 1.8 }],
      [2, { x: 1.8, y: 0.5, z: 1.6 }],
    ];
    for (const [t, position] of expected) {
      const sample: IAutoMovieMotionFrameSample = root.rate(t)!;
      assert.ok(AutoMovieCoreVector3.distance(sample.transform.position, position) < 1e-12);
      assert.ok(
        Math.abs(AutoMovieCoreQuaternion.dot(sample.transform.rotation, frame.rotation)) >
          1 - 1e-12,
        "the rotation stays fixed",
      );
      assert.ok(AutoMovieCoreVector3.distance(sample.velocity, velocity) < 1e-12);
      assert.ok(AutoMovieCoreVector3.length(sample.angularVelocity) < 1e-12);
      assert.ok(AutoMovieCoreVector3.length(sample.acceleration) < 1e-12);
    }
    // The published rate is the displacement over a second.
    const moved: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      root.at(2).position,
      root.at(1).position,
    );
    assert.ok(AutoMovieCoreVector3.distance(moved, velocity) < 1e-12);
  });
});

const SAILING: IAutoMovieMotionCourseSail = {
  type: "sail",
  hull: {
    mass: 900,
    length: 6,
    beam: 2,
    wetted: 12,
    metacentre: 1,
    keel: 1,
    depth: 1,
    vanishing: 75,
  },
  sails: [{ area: 10, height: 3 }],
  wind: { x: 0, y: 0, z: 8 },
  heading: 130,
  turn: { heading: 230, start: 3, rate: 10, acceleration: 5 },
};

function prepare(course: IAutoMovieMotionCourse): MovementResult<IMovementRoot> {
  return prepareMovementCourse(course, [], 0, { subject: "craft" }, () =>
    assert.fail("the course names no other movement"));
}

function value(result: MovementResult<IMovementRoot>): IMovementRoot {
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function finding(result: MovementResult<IMovementRoot>): MovementError {
  assert.ok(!result.success);
  return result.errors[0]!;
}

/** The first cue whose name starts so. */
function cue(root: IMovementRoot, name: string): number {
  const found = root.instants.find((instant) => instant.name.startsWith(name));
  assert.ok(found, root.instants.map((instant) => instant.name).join(", "));
  return found.time;
}
