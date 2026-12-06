import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { carryGestureHandGoal } from "./carryGestureHandGoal";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A turn of `degrees` about `axis`. */
function turnAbout(axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.prepareAxisAngle(axis)(degrees);
}

/** Whether two points agree to well below a micrometre. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.distance(a, b) < 1e-12;
}

/** A flat palm's goal at `point`, unturned. */
function goal(point: IAutoMovieVector3): IAutoMovieMotionHumanGestureStroke.IHand {
  return { surface: "palm", shape: "flat", point, rotation: IDENTITY, out: 0.05 };
}

describe("carryGestureHandGoal", () => {
  test("returns the goal itself for a gesture reading the posed trunk or an upright, unbent body", () => {
    const hand: IAutoMovieMotionHumanGestureStroke.IHand = goal({ x: 0.3, y: 1.4, z: 0.2 });
    const root: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0 };
    assert.equal(
      carryGestureHandGoal(hand, { base: { yaw: 0, pitch: 40, roll: 0, root } }, true),
      hand,
    );
    assert.equal(
      carryGestureHandGoal(hand, { base: { yaw: 75, pitch: 0, roll: 0, root } }, false),
      hand,
    );
  });

  test("turns the goal and its attitude together about the root by the tilt beyond the heading", () => {
    // A prone body: a place straight above the root in the heading frame lies
    // level with the root, at the same distance, and the hand turns with it.
    const root: IAutoMovieVector3 = { x: 1, y: 0.9, z: 2 };
    const hand: IAutoMovieMotionHumanGestureStroke.IHand = goal(
      AutoMovieEngineVector3.add(root, { x: 0, y: 0.5, z: 0 }),
    );
    const carried: IAutoMovieMotionHumanGestureStroke.IHand = carryGestureHandGoal(
      hand,
      { base: { yaw: 30, pitch: 90, roll: 0, root } },
      false,
    );
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(carried.point, root);
    assert.ok(Math.abs(AutoMovieEngineVector3.length(offset) - 0.5) < 1e-12);
    assert.ok(Math.abs(offset.y) < 1e-12);
    assert.ok(
      near(
        AutoMovieEngineQuaternion.rotateVector(carried.rotation, UP),
        AutoMovieEngineVector3.scale(offset, 2),
      ),
    );
    assert.deepEqual(
      [carried.surface, carried.shape, carried.out],
      ["palm", "flat", 0.05],
    );
  });

  test("moves the goal by the bend's carry, turned into the heading", () => {
    const root: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const hand: IAutoMovieMotionHumanGestureStroke.IHand = goal({ x: 0.1, y: 1.5, z: 0.3 });
    const carried: IAutoMovieMotionHumanGestureStroke.IHand = carryGestureHandGoal(
      hand,
      {
        base: { yaw: 90, pitch: 0, roll: 0, root },
        bend: { rotation: IDENTITY, from: { x: 0, y: 0.3, z: 0 }, to: { x: 0.2, y: 0.3, z: 0 } },
      },
      false,
    );
    const carry: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turnAbout(UP, 90),
      { x: 0.2, y: 0, z: 0 },
    );
    assert.ok(near(carried.point, AutoMovieEngineVector3.add(hand.point, carry)));
    assert.ok(AutoMovieEngineQuaternion.angle(carried.rotation, IDENTITY) < 1e-9);
  });

  test("turns the goal about the bend's start by the bend's rotation", () => {
    const bend: IAutoMovieQuaternion = turnAbout(UP, 90);
    const carried: IAutoMovieMotionHumanGestureStroke.IHand = carryGestureHandGoal(
      goal({ x: 0.4, y: 1.2, z: 0 }),
      {
        base: { yaw: 0, pitch: 0, roll: 0, root: { x: 0, y: 0, z: 0 } },
        bend: { rotation: bend, from: UP, to: UP },
      },
      false,
    );
    assert.ok(
      near(
        carried.point,
        AutoMovieEngineVector3.add(
          UP,
          AutoMovieEngineQuaternion.rotateVector(bend, { x: 0.4, y: 0.2, z: 0 }),
        ),
      ),
    );
    assert.ok(Math.abs(carried.point.y - 1.2) < 1e-12);
    assert.ok(AutoMovieEngineQuaternion.angle(carried.rotation, bend) < 1e-9);
  });
});
