import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeFrame } from "./AutoMovieArchetypeFrame";

const HALF_TURN_Y = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } as const;

function near(actual: { x: number; y: number; z: number }, expected: { x: number; y: number; z: number }, label: string): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(
      Math.abs(actual[axis] - expected[axis]) <= 1e-9,
      `${label}.${axis}: ${actual[axis]} is not ${expected[axis]}`,
    );
}

describe("AutoMovieArchetypeFrame", (): void => {
  test("copies a frame into independent records", (): void => {
    const source = AutoMovieArchetypeFrame.upright({ x: 1, y: 2, z: 3 });
    const copy = AutoMovieArchetypeFrame.copy(source);
    assert.deepEqual(copy, source);
    copy.translation.x = 9;
    copy.scale.y = 2;
    assert.equal(source.translation.x, 1);
    assert.equal(source.scale.y, 1);
  });

  test("stands an unrotated frame at a point with unit scale", (): void => {
    const frame = AutoMovieArchetypeFrame.upright({ x: 1, y: 2, z: 3 });
    assert.deepEqual(frame.translation, { x: 1, y: 2, z: 3 });
    assert.deepEqual(frame.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(frame.scale, { x: 1, y: 1, z: 1 });
  });

  test("faces a contact along its out and along directions", (): void => {
    const frame = AutoMovieArchetypeFrame.facing(
      { x: 1, y: 2, z: 3 },
      { x: 0, y: 0, z: 2 },
      { x: 3, y: 0, z: 0 },
    );
    assert.deepEqual(frame.translation, { x: 1, y: 2, z: 3 });
    near(AutoMovieArchetypeFrame.axis(frame, "y"), { x: 0, y: 0, z: 1 }, "out");
    near(AutoMovieArchetypeFrame.axis(frame, "x"), { x: 1, y: 0, z: 0 }, "along");
    assert.deepEqual(frame.scale, { x: 1, y: 1, z: 1 });
    assert.throws(() =>
      AutoMovieArchetypeFrame.facing({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }),
    );
  });

  test("reads coordinate axes and maps local points through a rotated frame", (): void => {
    const frame = {
      translation: { x: 1, y: 2, z: 3 },
      rotation: HALF_TURN_Y,
      scale: { x: 1, y: 1, z: 1 },
    };
    near(AutoMovieArchetypeFrame.axis(frame, "x"), { x: 0, y: 0, z: -1 }, "x");
    near(AutoMovieArchetypeFrame.axis(frame, "y"), { x: 0, y: 1, z: 0 }, "y");
    near(AutoMovieArchetypeFrame.axis(frame, "z"), { x: 1, y: 0, z: 0 }, "z");
    near(
      AutoMovieArchetypeFrame.point(frame, { x: 1, y: 2, z: 3 }),
      { x: 1 + 3, y: 2 + 2, z: 3 - 1 },
      "point",
    );
  });

  test("moves and composes frames while keeping the child's scale", (): void => {
    const parent = {
      translation: { x: 10, y: 0, z: 0 },
      rotation: HALF_TURN_Y,
      scale: { x: 1, y: 1, z: 1 },
    };
    const child = {
      translation: { x: 0, y: 0, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 2, y: 2, z: 2 },
    };
    const composed = AutoMovieArchetypeFrame.compose(parent, child);
    near(composed.translation, { x: 12, y: 0, z: 0 }, "compose origin");
    assert.deepEqual(composed.scale, child.scale);
    const moved = AutoMovieArchetypeFrame.move(
      { translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      child,
    );
    near(moved.translation, { x: 1, y: 2, z: 5 }, "move origin");
    assert.deepEqual(moved.scale, child.scale);
    const rotated = AutoMovieArchetypeFrame.move(
      { translation: { x: 0, y: 0, z: 0 }, rotation: HALF_TURN_Y },
      child,
    );
    near(rotated.translation, { x: 2, y: 0, z: 0 }, "rotated origin");
  });
});
