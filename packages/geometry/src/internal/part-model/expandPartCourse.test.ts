import type { IAutoMoviePartCourse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ModelIssues } from "../model-runtime/ModelIssues";
import { buildPartTravelChain } from "./buildPartTravelChain";
import { expandPartCourse } from "./expandPartCourse";

type Stations = Parameters<typeof buildPartTravelChain>[3];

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
