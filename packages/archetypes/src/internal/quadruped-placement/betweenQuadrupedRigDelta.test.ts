import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { betweenQuadrupedRigDelta } from "./betweenQuadrupedRigDelta";

const UNIT = { x: 1, y: 1, z: 1 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };
// A quarter turn about +Y: +X goes to -Z, +Z to +X.
const QUARTER = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

// 23 neutral bone frames along +X, and the same frames turned a quarter about
// +Y and lifted 1 m, except the bone at `still`, which stays.
function rig(still: number): [IAutoMovieTransform[], IAutoMovieTransform[]] {
  const neutral: IAutoMovieTransform[] = [];
  const current: IAutoMovieTransform[] = [];
  for (let i = 0; i < 23; i++) {
    neutral.push({ translation: { x: i, y: 0, z: 0 }, rotation: STILL, scale: UNIT });
    current.push(
      i === still
        ? { translation: { x: i, y: 0, z: 0 }, rotation: STILL, scale: UNIT }
        : { translation: { x: 0, y: 1, z: -i }, rotation: QUARTER, scale: UNIT },
    );
  }
  return [neutral, current];
}

describe("betweenQuadrupedRigDelta", (): void => {
  test("gives each bone the rigid map from its neutral to its current frame", (): void => {
    const [neutral, current] = rig(8);
    const deltas = betweenQuadrupedRigDelta(neutral, current);
    assert.equal(deltas.length, 23);
    deltas.forEach((delta, i): void => {
      assert.ok(delta !== undefined, `bone ${i} has a delta`);
      if (i === 8) {
        near(Math.abs(delta.rotation.w), 1);
        for (const value of [delta.rotation.x, delta.rotation.y, delta.rotation.z]) near(value, 0);
        for (const value of Object.values(delta.translation)) near(value, 0);
        return;
      }
      near(delta.rotation.x, 0);
      near(delta.rotation.y, Math.SQRT1_2);
      near(delta.rotation.z, 0);
      near(delta.rotation.w, Math.SQRT1_2);
      near(delta.translation.x, 0);
      near(delta.translation.y, 1);
      near(delta.translation.z, 0);
    });
  });

  test("refuses a state that misses a bone or has the wrong length", (): void => {
    const incomplete = (error: unknown): boolean =>
      error instanceof RangeError &&
      error.message === "Quadruped deltas require both complete actual FK states";
    const [neutral, current] = rig(-1);
    assert.throws(() => betweenQuadrupedRigDelta(neutral.slice(1), current), incomplete);
    const [first] = current;
    assert.ok(first !== undefined, "the rig has a trunk");
    assert.throws(() => betweenQuadrupedRigDelta(neutral, [...current, first]), incomplete);
    const holed: (IAutoMovieTransform | undefined)[] = [...current];
    holed[5] = undefined;
    assert.throws(() => betweenQuadrupedRigDelta(neutral, holed), incomplete);
  });

  test("refuses a frame that is not rigid, naming its bone", (): void => {
    const [neutral, current] = rig(-1);
    const head: IAutoMovieTransform | undefined = current[8];
    assert.ok(head !== undefined, "the rig has a head");
    current[8] = { ...head, scale: { x: 2, y: 2, z: 2 } };
    assert.throws(
      () => betweenQuadrupedRigDelta(neutral, current),
      (error: unknown) =>
        error instanceof RangeError && error.message === "Quadruped head requires a unit-scale frame",
    );
  });
});
