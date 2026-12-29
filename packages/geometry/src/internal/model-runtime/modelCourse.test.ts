import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform";
import { modelCourse } from "./modelCourse";

const RESOLVE = () => identity();

test("decides near-integer line and path repeat counts by metre residual without allocating per-copy distances (#8242)", (): void => {
  // R5: 0.3 m line at 0.1 m spacing matches an open path of 0.3 m (both give 4 copies).
  const line03 = modelCourse({
    parts: ["p"],
    spacing: 0.1,
    course: { type: "line", along: "x", length: 0.3, align: "min" },
  });
  const path03 = modelCourse({
    parts: ["p"],
    spacing: 0.1,
    course: { type: "path", pieces: [{ length: 0.3 }] },
  });
  assert.equal(line03.count, 4);
  assert.equal(path03.count, 4);

  // R5: 1.1 m with most 0.1 m gives 11 steps (12 copies for between).
  const line11 = modelCourse({
    parts: ["p"],
    spacing: { most: 0.1 },
    course: { type: "line", along: "x", length: 1.1, space: "between", align: "min" },
  });
  assert.equal(line11.count, 12);

  // R5 upward-rounded quotient control: 0.14 / 0.01 === 14.000000000000002 -> 14 steps, not 15!
  const line014 = modelCourse({
    parts: ["p"],
    spacing: { most: 0.01 },
    course: { type: "line", along: "x", length: 0.14, space: "start", align: "min" },
  });
  assert.equal(line014.count, 14);

  // Negative controls: genuine 1e-12 m overshoot/undershoot must NOT be snapped.
  const lineOver = modelCourse({
    parts: ["p"],
    spacing: { most: 0.01 },
    course: { type: "line", along: "x", length: 0.14 + 1e-12, space: "start", align: "min" },
  });
  assert.equal(lineOver.count, 15);
  const lineUnder = modelCourse({
    parts: ["p"],
    spacing: 0.1,
    course: { type: "line", along: "x", length: 0.3 - 1e-12, align: "min" },
  });
  assert.equal(lineUnder.count, 3);

  // Large-count control: count-proportional weld tolerance (1e-12 * 1e9 = 1e-3) must NOT snap 0.5 mm error.
  const bigCourse = modelCourse({
    parts: ["p"],
    spacing: { most: 0.001 },
    course: { type: "line", along: "x", length: 1_000_000 + 0.0005, space: "start", align: "min" },
  });
  assert.equal(bigCourse.count, 1_000_000_001);

  // P12: large uniform count does not allocate an O(count) distances array and preserves min/center/max alignments.
  const hugeMin = modelCourse({
    parts: ["p"],
    count: 1_000_000,
    spacing: 0.25,
    course: { type: "line", along: "x", align: "min" },
  });
  assert.equal(hugeMin.frame(999_999, RESOLVE).translation.x, 999_999 * 0.25);

  const hugeMax = modelCourse({
    parts: ["p"],
    count: 1_000_000,
    spacing: 0.25,
    course: { type: "line", along: "x", align: "max" },
  });
  assert.equal(hugeMax.frame(0, RESOLVE).translation.x, -(999_999 * 0.25));
  assert.equal(hugeMax.frame(999_999, RESOLVE).translation.x, 0);

  // P12: patterned line uses one cycle prefix and matches exact cumulative offsets.
  const patterned = modelCourse({
    parts: ["p"],
    count: 7,
    spacing: 0.5,
    pattern: [1, 2, 1],
    course: { type: "line", along: "y", align: "center" },
  });
  // Steps: 0, 0.5, 1.5, 2.0, 2.5, 3.5, 4.0 -> span = 4.0, center offset = 2.0.
  assert.deepEqual(
    Array.from({ length: 7 }, (_, i) => patterned.frame(i, RESOLVE).translation.y),
    [-2, -1.5, -0.5, 0, 0.5, 1.5, 2],
  );
});
