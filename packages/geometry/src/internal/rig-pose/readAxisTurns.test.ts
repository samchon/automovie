import type { IAutoMovieQuaternion, IAutoMovieRigRange, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { multiply, prepareAxisAngle } from "../rotation/quaternion";
import { readAxisTurns } from "./readAxisTurns";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

const axis = (direction: IAutoMovieVector3, range: IAutoMovieRigRange | null = null, rest: number = 0) =>
  ({ direction, range, rest }) as const;

/** One turn carried by the other, as a joint of three axes makes them. */
const turnOf = (...parts: readonly (readonly [direction: IAutoMovieVector3, degrees: number])[]): IAutoMovieQuaternion =>
  parts.reduce<IAutoMovieQuaternion>(
    (sum, [direction, degrees]) => multiply(sum, prepareAxisAngle(direction)(degrees)),
    { x: 0, y: 0, z: 0, w: 1 },
  );

const near = (actual: readonly number[], expected: readonly number[]): void => {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, index) =>
    assert.ok(Math.abs(value - expected[index]!) < 1e-6, `${actual.join()} is not ${expected.join()}`));
};

describe("readAxisTurns", (): void => {
  test("of the two readings of one turn takes the one nearer to the rest", (): void => {
    near(readAxisTurns([axis(X), axis(Z), axis(Y)], turnOf([X, 10], [Z, 20], [Y, 30])), [10, 20, 30]);
  });

  test("takes the farther reading where only that one lies in the ranges", (): void => {
    const axes = [axis(X), axis(Z, { least: 90, most: 180 }, 100), axis(Y)];
    near(readAxisTurns(axes, turnOf([X, 170], [Z, 120], [Y, -160])), [170, 120, -160]);
  });

  test("tells a value inside a range that goes past half a round", (): void => {
    near(readAxisTurns([axis(Y, { least: 180, most: 360 }, 270)], turnOf([Y, 200])), [200]);
  });

  test("keeps the whole turn where the first axis comes to lie along the third", (): void => {
    const turn: IAutoMovieQuaternion = turnOf([X, 40], [Z, 90], [Y, 25]);
    const [x, z, y]: readonly number[] = readAxisTurns([axis(X), axis(Z), axis(Y)], turn);
    const back: IAutoMovieQuaternion = turnOf([X, x!], [Z, z!], [Y, y!]);
    const same: number = turn.x * back.x + turn.y * back.y + turn.z * back.z + turn.w * back.w;
    assert.ok(Math.abs(Math.abs(same) - 1) < 1e-9, `${x}, ${z}, ${y}`);
  });
});
