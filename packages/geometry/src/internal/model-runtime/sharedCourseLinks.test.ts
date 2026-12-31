import type { IAutoMoviePartCourse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { expandPartCourse } from "../part-model/expandPartCourse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { ModelIssues } from "./ModelIssues";
import { prepareCourseLine } from "./prepareCourseLine";
import { sharedCourseLinks } from "./sharedCourseLinks";
import { sharedCoursePins } from "./sharedCoursePins";

test("shared ends locate each pin once while the chain stays on one piece", () => {
  for (const count of [8, 16]) {
    const line = prepareCourseLine({ type: "path", pieces: [{ radius: 10, turn: 90 }] });
    let reads = 0;
    const pins = sharedCoursePins({
      ...line,
      placeAt(way) {
        ++reads;
        return line.placeAt(way);
      },
    }, 0.5);
    const frames = sharedCourseLinks(pins(0.25, count));
    assert.equal(frames.length, count);
    const turn = 2 * Math.asin(0.025);
    for (const [i, { translation }] of frames.entries()) {
      const angle = (i + 0.5) * turn;
      const radius = 10 * Math.cos(turn / 2);
      assert.ok(Math.abs(translation.x - (10 - radius * Math.cos(angle))) < 1e-12);
      assert.ok(Math.abs(translation.z - radius * Math.sin(angle)) < 1e-12);
    }
    assert.ok(reads <= count + 1, `${reads} reads for ${count + 1} pins`);
  }
});

test("shared ends keep straight links out of another link's bend subdivision", () => {
  for (const count of [8, 16]) {
    const issues = new ModelIssues();
    const run = expandPartCourse({
      shape: {
        type: "path", link: 1, sharedEnds: true,
        pieces: [{ length: count - 0.5 }, { radius: 1, turn: 90 }],
      },
      count, travels: { by: "slide", step: "distance" },
    }, [], issues);
    assert.ok(run);
    const straight = run.stationsOf(0);
    const bent = run.stationsOf(count - 1);
    assert.ok(bent.length > 2);
    assert.equal(straight.length, 2);
    assert.equal(straight[0]!.frame.translation.z, 0);
    assert.ok(Math.abs(straight[1]!.frame.translation.z - (0.5 + Math.PI / 2)) < 1e-12);
    assert.deepEqual(issues.errors, []);
  }
});

test("shared ends sample a steady turn near its chord error bound", () => {
  const link = Math.PI / 6;
  const radius = Math.sqrt(1 - (link / 2) ** 2);
  const tolerance = 2.5e-7;
  const maxStep = 2 * Math.acos(1 - tolerance / radius);
  for (const span of [Math.PI / 4, Math.PI / 2]) {
    const issues = new ModelIssues();
    const run = expandPartCourse({
      shape: { type: "path", link, sharedEnds: true, pieces: [{ radius: 1, turn: 180 }] },
      count: 1, travels: { by: "slide", step: "distance" },
    }, [], issues);
    assert.ok(run);
    // Both pins are on the circle throughout this interval. Each 7.5 degree
    // piece can round up to the next even number of chords to reuse its middle.
    const start = Math.PI / 2 - span / 2;
    const end = start + span;
    const rows = run.stationsOf(0);
    let segments = 0;
    for (let i = 1; i < rows.length; ++i) {
      const a = rows[i - 1]!;
      const b = rows[i]!;
      if (b.steps <= start || a.steps >= end) continue;
      const left = a.frame.translation;
      const right = b.frame.translation;
      const distance = Math.hypot((left.x + right.x) / 2 - 1, (left.z + right.z) / 2);
      assert.ok(Math.abs(distance - radius) <= tolerance);
      ++segments;
    }
    assert.deepEqual(issues.errors, []);
    const bound = Math.ceil(span / maxStep) + 2 * Math.ceil(span / (Math.PI / 24)) + 2;
    assert.ok(segments <= bound, `${segments} chords exceed ${bound}`);
  }
});

test("shared ends advance by the first forward chord on either side of a straight", () => {
  for (const sign of [-1, 1]) {
    const issues = new ModelIssues();
    const run = expandPartCourse({
      shape: {
        type: "path", link: 0.5, sharedEnds: true,
        pieces: [{ length: 0.25 }, { radius: 1, turn: sign * 180 }],
      },
      count: 4,
    }, ["course"], issues);
    assert.ok(run);
    assert.deepEqual(issues.errors, []);
    let previous = { x: 0, z: -0.25 };
    for (const [index, { translation, rotation }] of run.frames.entries()) {
      const half = rotateVector(rotation, { x: 0, y: 0, z: 0.25 });
      assert.ok(Math.hypot(translation.x - half.x - previous.x, translation.z - half.z - previous.z) < 1e-12);
      const angle = index * 2 * Math.asin(0.25);
      previous = { x: sign * (1 - Math.cos(angle)), z: 0.25 + Math.sin(angle) };
      assert.ok(Math.hypot(translation.x + half.x - previous.x, translation.z + half.z - previous.z) < 1e-12);
    }
  }
});

test("shared ends reject ambiguous pitch, missing links and closed or fixed-heading paths", () => {
  const shape = { type: "path", pieces: [{ length: 2 }], sharedEnds: true } as const;
  const linked = { ...shape, link: 0.5 };
  for (const spec of [
    { shape, count: 3 },
    { shape: { ...linked, turns: false }, count: 3 },
    { shape: { ...linked, pieces: [{ radius: 1, turn: 360 }], closed: true }, count: 3 },
    { shape: linked, spacing: 0.5 },
    { shape: linked, count: 3, spacing: 0.4 },
    { shape: linked, count: 3, spacing: { most: 0.5 } },
  ] satisfies IAutoMoviePartCourse[]) {
    const issues = new ModelIssues();
    assert.equal(expandPartCourse(spec, ["course"], issues), null);
    assert.deepEqual(issues.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["course"]]]);
  }
  const issues = new ModelIssues();
  const run = expandPartCourse({
    shape: linked, count: 3, travels: { by: "drive", step: 1, closed: true },
  }, [], issues);
  assert.ok(run);
  assert.throws(() => run.stationsOf(0), /open travel/);
});
