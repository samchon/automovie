import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFormationCadenceSegment, IAutoMovieFormationMotion } from "@automovie/interface";

import { prepareFormationCadenceSegments } from "./prepareFormationCadenceSegments";

const REST = { translation: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0, spacingScale: { lateral: 1, depth: 1 } };

// A 3-4-5 march of 5 m that wheels 90 degrees between 1 s and 3 s.
const MARCH: IAutoMovieFormationMotion = {
  id: "march",
  formation: "unit",
  motion: "walk",
  start: 1,
  end: 3,
  from: REST,
  to: { ...REST, translation: { x: 3, y: 0, z: 4 }, facingOffsetDeg: 90 },
  easing: "linear",
};

function close(segment: IAutoMovieFormationCadenceSegment, want: IAutoMovieFormationCadenceSegment): boolean {
  return (
    segment.motion === want.motion &&
    segment.seconds === want.seconds &&
    segment.distance === want.distance &&
    Math.abs(segment.turn - want.turn) < 1e-15
  );
}

describe("prepareFormationCadenceSegments", () => {
  const read = prepareFormationCadenceSegments(
    [MARCH, { ...MARCH, id: "elsewhere", formation: "flank" }],
    "unit",
  );

  test("has no segment at or before the shot start", () => {
    assert.deepEqual(read(0), []);
    assert.deepEqual(read(-2), []);
  });

  test("holds without a motion before the cue and covers the cue's share", () => {
    const segments = read(2);
    assert.equal(segments.length, 2);
    assert.deepEqual(segments[0], { motion: null, seconds: 1, distance: 0, turn: 0 });
    // Half the march: 2.5 m and a quarter turn in radians, π/4.
    assert.ok(close(segments[1]!, { motion: "walk", seconds: 1, distance: 2.5, turn: Math.PI / 4 }), JSON.stringify(segments));
  });

  test("holds the last motion after the cue", () => {
    const segments = read(5);
    assert.equal(segments.length, 3);
    assert.ok(close(segments[1]!, { motion: "walk", seconds: 2, distance: 5, turn: Math.PI / 2 }));
    assert.deepEqual(segments[2], { motion: "walk", seconds: 2, distance: 0, turn: 0 });
  });

  test("folds the same segments a reader returns", () => {
    const distance = read.prepareFold(0, (sum: number, segment) => sum + segment.distance);
    assert.equal(distance(2), 2.5);
    assert.equal(distance(5), 5);
    assert.equal(distance(0), 0);
  });

  test("reads a cue that names no motion as one without a motion, whatever its action says", () => {
    const { motion: _, ...unnamed }: IAutoMovieFormationMotion = MARCH;
    const segments = prepareFormationCadenceSegments([unnamed], "unit")(2);
    assert.deepEqual(segments.map((segment) => segment.motion), [null, null]);
  });

  test("reads overlapping cues by traversal", () => {
    // The second cue starts before the first ends, so the prefix cache is skipped.
    const overlapping = prepareFormationCadenceSegments([MARCH, { ...MARCH, id: "again", start: 2, end: 4 }], "unit");
    const seconds = overlapping(4).reduce((sum: number, segment) => sum + segment.seconds, 0);
    assert.equal(seconds, 4);
  });

  test("counts a cue that lies inside an earlier one as no way and no time of its own", () => {
    const segments = prepareFormationCadenceSegments(
      [{ ...MARCH, end: 10 }, { ...MARCH, id: "inside", motion: "run", start: 2, end: 3 }],
      "unit",
    )(12);
    const sum = (read: (segment: IAutoMovieFormationCadenceSegment) => number): number =>
      segments.reduce((total: number, segment) => total + read(segment), 0);
    assert.ok(segments.every(({ seconds }) => seconds >= 0), JSON.stringify(segments));
    assert.equal(sum(({ seconds }) => seconds), 12);
    assert.equal(sum(({ distance }) => distance), 5);
    // The unit then holds what the later cue ended in.
    assert.deepEqual(segments.at(-1), { motion: "run", seconds: 2, distance: 0, turn: 0 });
  });
});
