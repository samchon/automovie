import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeFrame as Frame } from "../index";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

describe("Archetype frames", (): void => {
  test("map a local point and axis through a rotated and translated frame", (): void => {
    const frame: IAutoMovieTransform = {
      translation: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    };
    assertVector(Frame.point(frame, X), { x: 1, y: 2, z: 2 });
    assertVector(Frame.axis(frame, "z"), X);
  });

  test("turn and chain rigid motions around an off-origin pivot", (): void => {
    const turn: Frame.IMotion = Frame.turn(X, Z, 90);
    assertVector(turn.translation, { x: 1, y: -1, z: 0 });
    assertVector(Frame.move(turn, Frame.upright(X)).translation, X);

    const start: IAutoMovieTransform = {
      ...Frame.upright({ x: 2, y: 0, z: 0 }),
      scale: { x: 2, y: 3, z: 4 },
    };
    const moved: IAutoMovieTransform = Frame.move(turn, start);
    assertVector(moved.translation, { x: 1, y: 1, z: 0 });
    assert.deepEqual(moved.scale, { x: 2, y: 3, z: 4 });
    assertVector(Frame.move(Frame.chain(turn, turn), start).translation, ZERO);
  });

  test("provides the public unit scale to a facing frame", (): void => {
    const frame: IAutoMovieTransform = Frame.facing(ZERO, Z, X);
    assert.deepEqual(frame.scale, Frame.UNIT);
    assert.notEqual(frame.scale, Frame.UNIT);
  });
});

function assertVector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
