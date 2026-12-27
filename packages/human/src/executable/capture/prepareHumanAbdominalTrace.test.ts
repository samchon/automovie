import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindHumanTube } from "../../internal/test/skin-rig/bindHumanTube";
import { HUMAN_CAPTURE_STANCES } from "./HUMAN_CAPTURE_STANCES";
import { prepareHumanAbdominalTrace } from "./prepareHumanAbdominalTrace";
import { prepareHumanCaptureStance } from "./prepareHumanCaptureStance";

test("a displaced pelvis band keeps both free neighbours and all seventeen target levels", (): void => {
  // A narrow band above the hip, with a more lateral pair of free neighbours.
  const positions = [
    1, 0.91, 0, 1, 0.92, 0, 1, 0.93, 0, 1, 0.94, 0,
    1, 0.91, 0.1, 1, 0.94, 0.1, -1, 0.89, 0, -1, 0.95, 0,
  ];
  const indices = [0, 1, 4, 2, 3, 5, 1, 2, 4];
  const hip = { worldPosition: { x: 0, y: 0.9, z: 0 } };
  const held = new Map([[1, "hips"], [2, "hips"], [6, "hips"], [7, "hips"]]);
  const read = prepareHumanAbdominalTrace.rows(positions, indices, hip, held, 0.925);
  assert.deepEqual(read.neighbours, [0, 1, 2, 3]);
  assert.equal(read.heights.length, 17);
  // Exact stored extrema, then the plane height after metre-scale subtraction.
  assert.equal(read.low, positions[19]);
  assert.equal(read.high, positions[22]);
  assert.ok(nclose(read.heights[8]!, 0.025, 1e-12));
  assert.ok(nclose(read.heights[16]!, 0.05, 1e-12));
  assert.throws(() => prepareHumanAbdominalTrace.rows(positions, indices, hip, new Map(), 0.925), /No pelvis ring/u);
});

test("the abdominal trace keeps repeated tube rows through bends and a return to rest", (): void => {
  const { skin } = bindHumanTube(false);
  // Put the cut just above the tube's 900 mm hip. Its rings are about 10 mm
  // apart, so the same material point necessarily serves several levels.
  const lines: string[] = [];
  const read = prepareHumanAbdominalTrace(skin, { stature: 1520, axillaHeight: 1240 }, (line) => lines.push(line));
  const levels = lines.filter((line) => line.includes(" height="));
  assert.equal(levels.length, 17);
  assert.ok(levels.some((line) => line.includes("repeat=")));
  assert.ok(levels.every((line) => line.startsWith("rest[")));
  const rows = (line: string) => line.match(/\[\d+\]/gu) ?? [];
  const source = lines.flatMap(rows);
  const pose = prepareHumanCaptureStance(skin.model.rig!);
  const trace = (name: "neutral" | "seated") => {
    lines.length = 0;
    read({ root: null, values: pose(HUMAN_CAPTURE_STANCES[name]) });
    for (const line of lines.slice(0, 4)) assert.deepEqual(rows(line), source);
    assert.equal(lines.filter((line) => line.includes("front@face/back@face")).length, 4);
    return lines.slice();
  };
  const before = trace("neutral");
  trace("seated");
  assert.deepEqual(trace("neutral"), before);
});
