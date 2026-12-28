import type { IAutoMoviePartCourse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ModelIssues } from "../model-runtime/ModelIssues";
import { courseStations } from "../model-runtime/courseStations";
import { coursePath } from "../model-runtime/coursePath";
import { identity } from "../rigid-transforms/transform/identity";
import { buildPartTravelChain } from "./buildPartTravelChain";
import { expandPartCourse } from "./expandPartCourse";

type Stations = Parameters<typeof buildPartTravelChain>[3];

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
          buildPartTravelChain("slide", copy, "base", input, travels, false, [], (id) => id, issues);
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
