import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanTestShoulder } from "../../test/skin-rig/createHumanTestShoulder";
import { pitHumanSkins } from "../../test/skin-rig/pitHumanSkins";
import type { shoulderHumanTrunk } from "./shoulderHumanTrunk";
import { joinHumanShoulders } from "./joinHumanShoulders";

/** Rows of a trunk from the chest to the neck, every 5 mm. */
const drawTrunk = ({ tube }: Pick<shoulderHumanTrunk.IDrawn, "tube">): AutoMovieVector3Tuple[][] =>
  Array.from({ length: 29 }, (_, i) => Array.from({ length: 72 }, (__, k) => tube.at(2 + i / 14, 5 * k)));

test("the skin runs from the trunk to the deltoid without a groove in front and behind", () => {
  const { trunk, rows, joints, body, half } = createHumanTestShoulder();
  const joined = joinHumanShoulders(trunk, [{ rows, joints, half }], body);
  for (const sign of [1, -1] as const) for (const height of [112, 122, 132]) {
    const pit = (torso: AutoMovieVector3Tuple[][], arm: typeof rows) => pitHumanSkins([torso, arm], height, sign, [0, 120]);
    assert.ok(pit(drawTrunk(trunk), rows) > 10, `${pit(drawTrunk(trunk), rows)}`);
    // ESTIMATE: 1 mm cannot be seen in a fold as broad as the shoulder.
    assert.ok(pit(drawTrunk(joined.trunk), joined.arms[0]!) < 1, `${pit(drawTrunk(joined.trunk), joined.arms[0]!)} at ${height}, side ${sign}`);
  }
});

// Each step that laid an arm used to read the trunk for itself, by a search for every point of the arm.
test("one reading of the trunk serves both arms", () => {
  const counts = [1, 2].map((sides) => {
    const { trunk, rows, joints, body, half, reads } = createHumanTestShoulder();
    joinHumanShoulders(trunk, Array.from({ length: sides }, () => ({ rows, joints, half })), body);
    return reads();
  });
  // 37 directions of the left half at 52 places.
  assert.deepEqual(counts, [1924, 1924]);
});

test("the trunk below the chest and a person without an armpit stay as they are", () => {
  const { trunk, rows, joints, half, body } = createHumanTestShoulder();
  const joined = joinHumanShoulders(trunk, [{ rows, joints, half }], body);
  for (const turn of [0, 45, 135, 300]) assert.deepEqual(joined.trunk.tube.at(1.9, turn), trunk.tube.at(1.9, turn));
  const apart = joinHumanShoulders(trunk, [{ rows, joints, half }], { acromialHeight: 150 });
  assert.equal(apart.trunk, trunk);
  assert.equal(apart.arms[0], rows);
});

test("the trunk stays its own reflection", () => {
  const { trunk, rows, joints, half, body } = createHumanTestShoulder();
  const { at } = joinHumanShoulders(trunk, [{ rows, joints, half }], body).trunk.tube;
  for (const turn of [0, 30, 60, 90]) {
    const [[x, y, z], [mx, my, mz]] = [at(3, turn), at(3, 180 - turn)];
    assert.ok(Math.abs(x + mx) + Math.abs(y - my) + Math.abs(z - mz) < 1e-9);
  }
});
