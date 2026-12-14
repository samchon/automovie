import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieMotionHumanHand, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareWardrobeFootPinchSector } from "./prepareWardrobeFootPinchSector";

/**
 * Keep the world floor fixed while a heel-wall pinch rises.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Measures the admitted roll sector at floor height and at a raised exchange.
 * @evidence contracts/development/testing.md#independent-expectations The hand's wrist orbits the fixed pivot above the floor while the grip's world point stays fixed on the shoe.
 */
test("recovers a clear twist when nominal floor contact fails and widens a raised sector", () => {
  const nominal: IAutoMovieMotionHumanHand.IWrist = {
    point: { x: 0, y: 0.03, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const contact: IAutoMovieVector3 = { x: 0, y: 0, z: 0.1 };
  const axis: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const envelope = { lowest: (): number => -0.06 };
  const floor = prepareWardrobeFootPinchSector(nominal, contact, axis, 0, envelope);
  const raised: IAutoMovieMotionHumanHand.IWrist = {
    ...nominal, point: { ...nominal.point, y: nominal.point.y + 0.2 },
  };
  const lifted = prepareWardrobeFootPinchSector(raised, contact, axis, 0, envelope);
  assert.ok(floor && lifted);
  assert.ok(floor.wrist.point.y > nominal.point.y);
  assert.equal(lifted.wrist, raised);
  assert.ok(lifted.turn.to - lifted.turn.from > floor.turn.to - floor.turn.from);

  const pivot = { x: 0, y: nominal.point.y, z: contact.z };
  const turn = AutoMovieCoreQuaternion.prepareAxisAngle(axis);
  for (const degrees of [floor.turn.from, 0, floor.turn.to]) {
    const rotation = AutoMovieCoreQuaternion.multiply(floor.wrist.rotation, turn(degrees));
    const point = AutoMovieCoreVector3.subtract(pivot, AutoMovieCoreQuaternion.rotateVector(rotation, contact));
    assert.ok(point.y + envelope.lowest() >= AutoMovieCoreFilmTolerance.RIGID);
  }
  const reached = AutoMovieCoreVector3.add(
    floor.wrist.point, AutoMovieCoreQuaternion.rotateVector(floor.wrist.rotation, contact),
  );
  assert.ok(AutoMovieCoreVector3.distance(reached, pivot) < 1e-12);
});
