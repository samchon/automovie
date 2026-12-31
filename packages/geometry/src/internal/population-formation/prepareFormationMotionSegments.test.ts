import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFormationMotion, IAutoMovieFormationMotionSegment } from "@automovie/interface";

import { watchMath } from "../test/watchMath";
import { prepareFormationMotionSegments } from "./prepareFormationMotionSegments";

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

function close(segment: IAutoMovieFormationMotionSegment, want: IAutoMovieFormationMotionSegment): boolean {
  return (
    segment.motion === want.motion &&
    segment.seconds === want.seconds &&
    segment.distance === want.distance &&
    Math.abs(segment.turn - want.turn) < 1e-15
  );
}

describe("prepareFormationMotionSegments", () => {
  const read = prepareFormationMotionSegments(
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
    const segments = prepareFormationMotionSegments([unnamed], "unit")(2);
    assert.deepEqual(segments.map((segment) => segment.motion), [null, null]);
  });

  test("reads overlapping cues by traversal", () => {
    // The second cue starts before the first ends, so the prefix cache is skipped.
    const overlapping = prepareFormationMotionSegments([MARCH, { ...MARCH, id: "again", start: 2, end: 4 }], "unit");
    const seconds = overlapping(4).reduce((sum: number, segment) => sum + segment.seconds, 0);
    assert.equal(seconds, 4);
  });

  test("counts a cue that lies inside an earlier one as no way and no time of its own", () => {
    const segments = prepareFormationMotionSegments(
      [{ ...MARCH, end: 10 }, { ...MARCH, id: "inside", motion: "run", start: 2, end: 3 }],
      "unit",
    )(12);
    const sum = (read: (segment: IAutoMovieFormationMotionSegment) => number): number =>
      segments.reduce((total: number, segment) => total + read(segment), 0);
    assert.ok(segments.every(({ seconds }) => seconds >= 0), JSON.stringify(segments));
    assert.equal(sum(({ seconds }) => seconds), 12);
    assert.equal(sum(({ distance }) => distance), 5);
    // The unit then holds what the later cue ended in.
    assert.deepEqual(segments.at(-1), { motion: "run", seconds: 2, distance: 0, turn: 0 });
  });

  describe("over cues that nest, overlap and end together", () => {
    function cue(motion: string, start: number, end: number, metres: number): IAutoMovieFormationMotion {
      return {
        id: motion, formation: "unit", motion, start, end, easing: "linear",
        from: REST, to: { ...REST, translation: { x: metres, y: 0, z: 0 } },
      };
    }
    // The run lies inside the walk, half of the trot under it, and the halt takes no time.
    const cues: IAutoMovieFormationMotion[] = [
      cue("walk", 1, 5, 8), cue("run", 2, 3, 9), cue("trot", 3, 7, 4), cue("halt", 7, 7, 1), cue("march", 9, 10, 3),
    ];
    const nested = prepareFormationMotionSegments(cues, "unit");
    /** Motion, seconds and metres of each interval, followed by hand along the clock. */
    const WALK: readonly (readonly [number, readonly (readonly [string | null, number, number])[]])[] = [
      [1, [[null, 1, 0]]],
      [4, [[null, 1, 0], ["walk", 3, 6], ["run", 0, 0], ["trot", 0, 0]]],
      [6, [[null, 1, 0], ["walk", 4, 8], ["run", 0, 0], ["trot", 1, 1]]],
      [7, [[null, 1, 0], ["walk", 4, 8], ["run", 0, 0], ["trot", 2, 2]]],
      [8, [[null, 1, 0], ["walk", 4, 8], ["run", 0, 0], ["trot", 2, 2], ["halt", 0, 0], ["halt", 1, 0]]],
      [10, [[null, 1, 0], ["walk", 4, 8], ["run", 0, 0], ["trot", 2, 2], ["halt", 0, 0], ["halt", 2, 0], ["march", 1, 3]]],
    ];

    test("lists the intervals in the order of the clock", () => {
      for (const [t, want] of WALK)
        assert.deepEqual(nested(t).map(({ motion, seconds, distance }) => [motion, seconds, distance]), want, `at ${t}`);
    });

    test("folds them in that order with no more than the started cues after the prefix", () => {
      let adds: number = 0;
      // Text keeps the order that a sum would hide.
      const fold = nested.prepareFold("", (told: string, { motion, seconds, distance }): string => {
        ++adds;
        return `${told}|${motion},${seconds},${distance}`;
      });
      for (const [t, want] of WALK) {
        adds = 0;
        assert.equal(fold(t), want.map((one) => `|${String(one[0])},${one[1]},${one[2]}`).join(""), `at ${t}`);
        // At 4 s the run and the trot have begun under the walk.
        assert.ok(adds <= (t === 4 ? 3 : 1), `${adds} additions at ${t}`);
      }
    });
  });

  test("searches the cues by halves and folds a late second with one addition", () => {
    for (const count of [16, 32]) {
      const cues = Array.from({ length: count }, (_, i) => ({ ...MARCH, id: `m${i}`, start: 3 * i, end: 3 * i + 2 }));
      const cadence = prepareFormationMotionSegments(cues, "unit");
      let adds: number = 0;
      const fold = cadence.prepareFold(0, (sum: number, { distance }): number => {
        ++adds;
        return sum + distance;
      });
      // One interval for each cue and one for each gap after another cue.
      assert.equal(adds, 2 * count - 1);
      const late: number = 3 * count - 2;
      adds = 0;
      let metres: number = 0;
      const midpoints: number = watchMath("floor", (): void => void (metres = fold(late))).length;
      assert.ok(midpoints > 0 && midpoints <= Math.log2(count) + 1, `${midpoints} midpoints`);
      assert.ok(count > Math.log2(count) + 1);
      assert.ok(adds <= 1, `${adds} additions`);
      // The last cue has run for one of its two seconds.
      assert.equal(metres, 5 * (count - 0.5));
      // A fold of the whole list adds each interval again.
      assert.ok(cadence(late).length > 1);
    }
  });
});
