import type { IAutoMoviePartCourse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ModelIssues } from "../model-runtime/ModelIssues";
import { courseStations } from "../model-runtime/courseStations";
import { coursePath } from "../model-runtime/coursePath";
import { travelPlaces } from "../model-runtime/travelPlaces";
import { identity } from "../rigid-transforms/transform/identity";
import { buildPartTravelChain } from "./buildPartTravelChain";
import { expandPartCourse } from "./expandPartCourse";

type Stations = Parameters<typeof travelPlaces>[0];

test("Define deterministic numeric course keys and reject sibling identity conflicts", () => {
  for (const count of [8, 16]) {
    for (const first of [0, 1, Number.MAX_SAFE_INTEGER - (count - 1)]) {
      const issues = new ModelIssues();
      const run = expandPartCourse({ shape: { type: "circle" }, first, count }, [], issues);
      assert.ok(run);
      assert.deepEqual(run.keys, Array.from({ length: count }, (_, i) => String(first + i)));
      const explicit = expandPartCourse({ shape: { type: "circle" }, keys: run.keys, count }, [], issues);
      assert.ok(explicit);
      assert.deepEqual(run.frames, explicit.frames);
      assert.deepEqual(run.stationsOf(0), []);
      assert.deepEqual(issues.errors, []);
    }
    for (const first of [-1, 0.5, Number.MAX_SAFE_INTEGER, 1]) {
      let frames = 0;
      const issues = new ModelIssues();
      const run = expandPartCourse({
        shape: { type: "circle", get clockwise() { ++frames; return false; } }, first, count,
        ...(first === 1 && { keys: Array.from({ length: count }, (_, i) => String(i)) }),
      }, ["course"], issues);
      assert.equal(frames, 0);
      assert.equal(run, null);
      assert.deepEqual(issues.errors.map(({ kind, segments }) => [kind, ...segments]), [
        [first === 1 ? "conflict" : "range", "course", "first"],
      ]);
    }
  }
});

test("invalid course counts are reported before generating or naming copies", () => {
  for (const count of [0, -1, 1.5, NaN, Infinity, 0x1_0000_0000]) {
    const issues = new ModelIssues();
    // Empty keys guard against materializing an oversized array if admission regresses.
    assert.equal(expandPartCourse({
      shape: { type: "circle" }, count, keys: [],
    }, ["course"], issues), null);
    assert.deepEqual(issues.errors.map(({ kind, segments }) => [kind, ...segments]), [["range", "course"]]);
  }
});

test("nonfinite line inputs cannot enter placements", () => {
  for (const spec of [
    { spacing: NaN }, { spacing: Infinity }, { spacing: 1, pattern: [NaN] }, { spacing: 1, pattern: [Infinity] },
  ]) {
    const issues = new ModelIssues();
    const line = expandPartCourse({
      shape: { type: "line", along: "x", align: "min" }, count: 2, ...spec,
    }, ["course"], issues);
    assert.equal(line, null);
    assert.deepEqual(issues.errors.map(({ kind, segments }) => [kind, ...segments]), [["range", "course"]]);
  }
});

test("an open uniform line needs only its ends and each copy's rest station", () => {
  for (const count of [16, 32])
    for (const step of [0.5, -0.5, "distance"] as const) {
      const issues = new ModelIssues();
      const travels: IAutoMoviePartCourse.ITravel = { by: "run", step };
      const line = expandPartCourse({
        shape: { type: "line", along: "x", align: "center", length: (count - 1) / 4 },
        count, travels,
      }, [], issues);
      assert.ok(line);
      let rows = 0;
      for (let copy = 0; copy < count; ++copy) {
        const stations: Stations = line.stationsOf(copy);
        rows += stations.length;
        const chain = (input: Stations): ReturnType<typeof buildPartTravelChain> =>
          buildPartTravelChain(
            "slide", copy, "base", travelPlaces(input, step), travels.by, false, [], (id) => id, issues,
          );
        const full: Stations = line.frames.map((frame, i) => ({
          frame, steps: (i - copy) * (step === "distance" ? 0.25 : 1),
        }));
        assert.deepEqual(chain(stations), chain(full));
      }
      assert.deepEqual(issues.errors, []);
      assert.equal(rows, 3 * count - 2);
    }
});

test("Close travelling assemblies on an open course without losing the return station", () => {
  for (const step of [1, -1, "distance"] as const) {
    const issues = new ModelIssues();
    const run = expandPartCourse({
      shape: { type: "path", pieces: [{ length: 7 }] }, count: 2, spacing: 3,
      travels: { by: "run", step, closed: true },
    }, [], issues);
    assert.ok(run && run.closed);
    const places = [identity(), identity()];
    places[1]!.translation.z = 3;
    const explicit = courseStations({ places, linear: false, closed: true }, step === "distance");
    for (const i of [0, 1]) {
      const rows: Stations = run.stationsOf(i);
      assert.deepEqual(rows, explicit(i));
      assert.deepEqual(rows.map((row) => row.steps), step === "distance" ? [0, 3, 6] : [0, 1, 2]);
      assert.deepEqual(rows.map((row) => row.frame.translation.z), i ? [3, 0, 3] : [0, 3, 0]);
      const { places, still } = travelPlaces(rows, step);
      assert.equal(still, step === -1 ? 2 : 0);
      assert.deepEqual(places.map(({ leader }) => leader || 0),
        step === -1 ? [-2, -1, 0] : step === 1 ? [0, 1, 2] : [0, 3, 6]);
    }
    assert.deepEqual(issues.errors, []);
  }
});

test("path stations reuse every prepared copy frame and never mount an unused tail", () => {
  const mounts = [8, 16].map((count) => {
    const path = coursePath({ type: "path", pieces: Array.from({ length: count }, () => ({ length: 1 })) });
    const frames = Array.from({ length: count }, (_, i) => path.at(i));
    let calls = 0;
    const course = {
      path, spacing: 1, count, closed: true, copyFrame: (i: number) => frames[i]!,
      frame: (at: number) => { ++calls; return path.at(at); },
    };
    const stations = courseStations(course, false);
    for (let i = 0; i < count; ++i) stations(i);
    return calls;
  });
  assert.deepEqual(mounts, [0, 0]);
});

test("a patterned line and a returning line retain their nonuniform travel", () => {
  const issues = new ModelIssues();
  for (const closed of [false, true]) {
    const course = expandPartCourse({
      shape: { type: "line", along: "y", align: "min" },
      count: 6, spacing: 0.25, pattern: [1, 2],
      travels: { by: "run", step: 1, ...(closed && { closed: true as const }) },
    }, [], issues);
    assert.ok(course);
    const stations = course.stationsOf(2);
    assert.equal(stations.length, closed ? 7 : 6);
    assert.deepEqual(stations.map(({ frame }) => frame.translation.y),
      closed ? [0.75, 1, 1.5, 1.75, 0, 0.25, 0.75] : [0, 0.25, 0.75, 1, 1.5, 1.75]);
  }
  assert.deepEqual(issues.errors, []);
});

test("course least, ordinal and shape-free chain bounds", () => {
  // Explicit least: 0 accepts count 0 with zero findings and still rejects invalid raw counts.
  {
    const issues = new ModelIssues();
    const empty = expandPartCourse(
      { shape: { type: "circle" }, count: 0, least: 0, first: 1 },
      ["course"],
      issues,
    );
    assert.ok(empty);
    assert.equal(empty.count, 0);
    assert.deepEqual(empty.keys, []);
    assert.deepEqual(empty.frames, []);
    assert.deepEqual(issues.errors, []);
  }
  for (const count of [-1, 0.5, 1.5, NaN, Infinity, 0x1_0000_0000]) {
    const issues = new ModelIssues();
    assert.equal(
      expandPartCourse({ shape: { type: "circle" }, count, least: 0 }, ["course"], issues),
      null,
    );
    assert.deepEqual(
      issues.errors.map(({ kind, segments }) => [kind, ...segments]),
      [["range", "course"]],
    );
  }
  // Explicit least: 2 rejects 0 and 1, accepts 2.
  for (const count of [0, 1]) {
    const issues = new ModelIssues();
    assert.equal(
      expandPartCourse({ shape: { type: "circle" }, count, least: 2 }, ["course"], issues),
      null,
    );
    assert.deepEqual(
      issues.errors.map(({ kind, segments }) => [kind, ...segments]),
      [["range", "course"]],
    );
  }
  {
    const issues = new ModelIssues();
    const pair = expandPartCourse(
      { shape: { type: "circle" }, count: 2, least: 2 },
      ["course"],
      issues,
    );
    assert.ok(pair && pair.count === 2);
    assert.deepEqual(issues.errors, []);
  }
  // Shape-free chain requires explicit count and rejects travels.
  {
    const issues = new ModelIssues();
    const chained = expandPartCourse(
      { count: 4, first: 1, chain: { from: "end", to: "start" } },
      ["course"],
      issues,
    );
    assert.ok(chained && chained.count === 4);
    assert.deepEqual(chained.keys, ["1", "2", "3", "4"]);
    assert.deepEqual(issues.errors, []);
  }
  {
    const issues = new ModelIssues();
    assert.equal(
      expandPartCourse({ chain: { from: "end", to: "start" } }, ["course"], issues),
      null,
    );
    assert.deepEqual(
      issues.errors.map(({ kind, segments }) => [kind, ...segments]),
      [["range", "course", "count"]],
    );
  }
  {
    const issues = new ModelIssues();
    assert.equal(
      expandPartCourse(
        { count: 2, chain: { from: "end", to: "start" }, travels: { by: "run", step: 1 } },
        ["course"],
        issues,
      ),
      null,
    );
    assert.deepEqual(
      issues.errors.map(({ kind, segments }) => [kind, ...segments]),
      [["unsupported", "course", "travels"]],
    );
  }
  {
    const issues = new ModelIssues();
    assert.equal(
      expandPartCourse({ shape: { type: "circle" }, count: 2, ordinal: "" }, ["course"], issues),
      null,
    );
    assert.deepEqual(
      issues.errors.map(({ kind, segments }) => [kind, ...segments]),
      [["range", "course", "ordinal"]],
    );
  }
});

test("filled line course subtracts unordered exclusions, ignores zero-length exclusions, and subdivides by spacing.most", () => {
  // Centered L = 6 with unordered overlapping exclusions and a zero-length [0, 0] exclusion
  // that must not split the continuous [-1, 1] remainder.
  const exclude = [[1, 2], [-2, -1], [1.5, 2.5], [0, 0]] as const;
  {
    const issues = new ModelIssues();
    const cells = expandPartCourse(
      {
        shape: { type: "line", along: "z", align: "center", length: 6 },
        spacing: { most: 1 },
        fill: { length: "cell", exclude },
      },
      ["course"],
      issues,
    );
    assert.ok(cells);
    assert.deepEqual(issues.errors, []);
    assert.equal(cells.count, 4);
    assert.deepEqual(
      cells.frames.map((f) => f.translation.z),
      [-2.5, -0.5, 0.5, 2.75],
    );
    assert.deepEqual(cells.copyLengths, [1, 1, 1, 0.5]);
  }
  {
    const issues = new ModelIssues();
    const whole = expandPartCourse(
      {
        shape: { type: "line", along: "z", align: "center", length: 6 },
        fill: { length: "run", exclude },
      },
      ["course"],
      issues,
    );
    assert.ok(whole);
    assert.deepEqual(issues.errors, []);
    assert.equal(whole.count, 3);
    assert.deepEqual(
      whole.frames.map((f) => f.translation.z),
      [-2.5, 0, 2.75],
    );
    assert.deepEqual(whole.copyLengths, [1, 2, 0.5]);
  }
  // Fully excluded line: allowed with least: 0, refused with default least: 1.
  {
    const issues = new ModelIssues();
    const empty = expandPartCourse(
      {
        shape: { type: "line", along: "x", align: "min", length: 4 },
        least: 0,
        fill: { length: "run", exclude: [[-1, 5]] },
      },
      ["course"],
      issues,
    );
    assert.ok(empty);
    assert.equal(empty.count, 0);
    assert.deepEqual(empty.copyLengths, []);
    assert.deepEqual(issues.errors, []);
  }
  {
    const issues = new ModelIssues();
    assert.equal(
      expandPartCourse(
        {
          shape: { type: "line", along: "x", align: "min", length: 4 },
          fill: { length: "run", exclude: [[0, 4]] },
        },
        ["course"],
        issues,
      ),
      null,
    );
    assert.deepEqual(
      issues.errors.map(({ kind, segments }) => [kind, ...segments]),
      [["range", "course"]],
    );
  }
  // Negative controls: invalid exclude order, disallowed spacing/count/shape/empty name.
  for (const [spec, expectedKind, expectedTail] of [
    [
      {
        shape: { type: "line", along: "z", align: "center", length: 4 },
        fill: { length: "run", exclude: [[2, 1]] },
      },
      "range",
      "exclude.0",
    ],
    [
      {
        shape: { type: "line", along: "z", align: "center", length: 4 },
        fill: { length: "" },
      },
      "range",
      "length",
    ],
    [
      {
        shape: { type: "line", along: "z", align: "center", length: 4 },
        spacing: { least: 1 },
        fill: { length: "run" },
      },
      "unsupported",
      "spacing",
    ],
    [
      {
        shape: { type: "line", along: "z", align: "center", length: 4 },
        count: 2,
        fill: { length: "run" },
      },
      "conflict",
      "count",
    ],
    [
      {
        shape: { type: "circle" },
        fill: { length: "run" },
      },
      "unsupported",
      "shape",
    ],
  ] as const) {
    const issues = new ModelIssues();
    assert.equal(
      expandPartCourse(spec as IAutoMoviePartCourse, ["course"], issues),
      null,
    );
    assert.ok(
      issues.errors.some(
        (e) => e.kind === expectedKind && e.segments.join(".").endsWith(expectedTail),
      ),
      JSON.stringify(issues.errors),
    );
  }
});

test("selects positive remainders before spacing via fill.intervals only/except and diagnoses invalid selectors", (): void => {
  // Centred L=6 with unsorted overlapping holes gives 3 remainders:
  // r=0: [-3, -2] (1 m), r=1: [-1, 1] (2 m -> 2 cells at -0.5, 0.5 with most: 1), r=2: [2.5, 3] (0.5 m).
  const baseShape = { type: "line" as const, along: "x" as const, align: "center" as const, length: 6 };
  const exclude = [[1, 2], [-2, -1], [1.5, 2.5]] as const;

  const onlyOneIssues = new ModelIssues();
  const onlyOne = expandPartCourse(
    {
      shape: baseShape,
      fill: { length: "span", exclude, intervals: { only: [1, 1, 99] } },
      spacing: { most: 1 },
    },
    ["course"],
    onlyOneIssues,
  );
  assert.deepEqual(onlyOneIssues.errors, []);
  assert.ok(onlyOne !== null);
  assert.deepEqual(onlyOne.keys, ["0", "1"]);
  assert.deepEqual(onlyOne.frames.map((f) => f.translation.x), [-0.5, 0.5]);
  assert.deepEqual(onlyOne.copyLengths, [1, 1]);

  const exceptOneIssues = new ModelIssues();
  const exceptOne = expandPartCourse(
    {
      shape: baseShape,
      fill: { length: "span", exclude, intervals: { except: [1, 1, 5] } },
      spacing: { most: 1 },
    },
    ["course"],
    exceptOneIssues,
  );
  assert.deepEqual(exceptOneIssues.errors, []);
  assert.ok(exceptOne !== null);
  assert.deepEqual(exceptOne.keys, ["0", "1"]);
  assert.deepEqual(exceptOne.frames.map((f) => f.translation.x), [-2.5, 2.75]);
  assert.deepEqual(exceptOne.copyLengths, [1, 0.5]);

  // Unsorted only: [2, 0] preserves line order (r=0 before r=2).
  const orderedIssues = new ModelIssues();
  const ordered = expandPartCourse(
    {
      shape: baseShape,
      fill: { length: "span", exclude, intervals: { only: [2, 0] } },
    },
    ["course"],
    orderedIssues,
  );
  assert.deepEqual(orderedIssues.errors, []);
  assert.ok(ordered !== null);
  assert.deepEqual(ordered.frames.map((f) => f.translation.x), [-2.5, 2.75]);
  assert.deepEqual(ordered.copyLengths, [1, 0.5]);

  // Empty only: [] produces 0 copies with least: 0, and a range finding under default least: 1.
  const emptyAllowedIssues = new ModelIssues();
  const emptyAllowed = expandPartCourse(
    {
      shape: baseShape,
      fill: { length: "span", exclude, intervals: { only: [] } },
      least: 0,
    },
    ["course"],
    emptyAllowedIssues,
  );
  assert.deepEqual(emptyAllowedIssues.errors, []);
  assert.ok(emptyAllowed !== null);
  assert.equal(emptyAllowed.count, 0);
  assert.deepEqual(emptyAllowed.copyLengths, []);

  const emptyRejectedIssues = new ModelIssues();
  assert.equal(
    expandPartCourse(
      {
        shape: baseShape,
        fill: { length: "span", exclude, intervals: { only: [] } },
      },
      ["course"],
      emptyRejectedIssues,
    ),
    null,
  );
  assert.equal(emptyRejectedIssues.errors.length, 1);

  // Empty except: [] keeps all remainders identically to omission.
  const exceptEmptyIssues = new ModelIssues();
  const exceptEmpty = expandPartCourse(
    {
      shape: baseShape,
      fill: { length: "span", exclude, intervals: { except: [] } },
      spacing: { most: 1 },
    },
    ["course"],
    exceptEmptyIssues,
  );
  assert.deepEqual(exceptEmptyIssues.errors, []);
  assert.ok(exceptEmpty !== null);
  assert.deepEqual(exceptEmpty.frames.map((f) => f.translation.x), [-2.5, -0.5, 0.5, 2.75]);
  assert.deepEqual(exceptEmpty.copyLengths, [1, 1, 1, 0.5]);

  // Negative, fractional, and conflicting only+except interval selectors produce findings at exact paths.
  const badIndexIssues = new ModelIssues();
  assert.equal(
    expandPartCourse(
      {
        shape: baseShape,
        fill: { length: "span", exclude, intervals: { only: [-1, 1.5] } },
      },
      ["course"],
      badIndexIssues,
    ),
    null,
  );
  assert.deepEqual(
    badIndexIssues.errors.map((e) => e.segments.join(".")),
    ["course.fill.intervals.only.0", "course.fill.intervals.only.1"],
  );

  const bothIssues = new ModelIssues();
  assert.equal(
    expandPartCourse(
      {
        shape: baseShape,
        fill: {
          length: "span",
          exclude,
          intervals: { only: [0], except: [1] } as never,
        },
      },
      ["course"],
      bothIssues,
    ),
    null,
  );
  assert.ok(
    bothIssues.errors.some(
      (e) => e.kind === "conflict" && e.segments.join(".") === "course.fill.intervals",
    ),
    JSON.stringify(bothIssues.errors),
  );
});
