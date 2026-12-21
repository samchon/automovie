import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanConicSectionPrepare } from "../../conic/conic-section/humanConicSectionPrepare";
import { humanSegmentFrameColumns } from "../../kinematics/segment-frame/humanSegmentFrameColumns";
import type { HumanTrunkSketch } from "./HumanTrunkSketch";
import { buildHumanTrunkSketches } from "./buildHumanTrunkSketches";

function frame(origin: AutoMovieVector3Tuple) {
  return humanSegmentFrameColumns(origin, [[0, 0, -1], [0, 1, 0], [1, 0, 0]]);
}

const sketches: HumanTrunkSketch[] = [
  ["pelvis", -20, 80, -90, [10, 130], [0.45, 0.5], [0.4, 0.55]],
  ["thorax", -40, 110, -85, [10, 155], [0.4, 0.51, 0.49], [0.45, 0.5]],
];

function resolve(advance: number, rows = sketches) {
  const frames = new Map([
    ["pelvis", frame([30, 120, 15])],
    ["thorax", frame([30, 550, 15 + advance])],
  ]);
  const wall = buildHumanTrunkSketches(rows, frames, [30, 20, 0]);
  const read = humanConicSectionPrepare(wall.layout);
  return wall.knots.map((height, i) => ({
    height, points: read(wall.values.map((column) => column[i]!)).input.points,
  }));
}

test("a rotated bind carries both flank contacts and the sagittal supports", () => {
  const [hip, chest] = resolve(5);
  assert.equal(hip!.height, 80);
  assert.equal(chest!.height, 490);
  assert.deepEqual(chest!.points.filter((_, i) => i % 2 === 0), [
    [130, 0], [30, 155], [-65, 0], [30, -155],
  ]);
  const moved = resolve(17);
  assert.deepEqual(moved[0], hip);
  assert.equal(moved[1]!.points[0]![0], 142);
  assert.equal(moved[1]!.points[4]![0], -53);
});

test("editing the front curve leaves the posterior arc and the pelvis intact", () => {
  const [hip, chest] = resolve(5);
  const edited = resolve(5, [
    sketches[0]!,
    ["thorax", -40, 110, -85, [10, 155], [0.55, 0.51, 0.49], [0.45, 0.5]],
  ]);
  assert.deepEqual(edited[0], hip);
  assert.notDeepEqual(edited[1]!.points[1], chest!.points[1]);
  assert.deepEqual(edited[1]!.points.slice(2, 7), chest!.points.slice(2, 7));
  assert.throws(() => resolve(5, [...sketches].reverse()), /station/);
});
