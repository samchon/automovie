import type { IAutoMovieRoutePlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { askRoute } from "./askRoute";
import { planRoute } from "./planRoute";

const STILL = { x: 0, y: 0, z: 0, w: 1 };

/** A yard of 10 m by 10 m, through which a ball on one contact goes 3 m. */
const YARD: IAutoMovieRoutePlan.IProps = {
  scene: [{
    id: "yard", entryId: "yard", partId: null, anchored: true, material: null,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    bounds: { min: { x: -5, y: -1, z: -5 }, max: { x: 5, y: 1, z: 5 } },
    geometry: {
      kind: "ground", spaceId: "yard", surfaceId: "yard", key: "yard", rule: { kind: "constant", value: 0 }, holes: [],
      boundary: [{ x: -5, z: -5 }, { x: -5, z: 5 }, { x: 5, z: 5 }, { x: 5, z: -5 }],
    },
  }],
  body: {
    shapes: [{ id: "ball", material: "", kind: "sphere", radius: 0.3, transform: { position: { x: 0, y: 0.4, z: 0 }, rotation: STILL } }],
    contacts: [{ x: 0, z: 0 }], turning: { radius: 1, courses: [0] }, slope: 0.5, step: 0.2, gap: 0.5,
  },
  from: { position: { x: 0, y: 0, z: -1.5 } },
  to: { position: { x: 0, y: 0, z: 1.5 } },
  spacing: 0.5,
  most: 2_000,
};

describe("a way that is asked for", (): void => {
  it("is the planned one where nothing is wrong", (): void => {
    const answer = askRoute(YARD);
    assert.ok(answer.success);
    assert.deepEqual(answer, planRoute(YARD));
  });

  it("leaves out a sideways course on curves, tells it and plans with the others", (): void => {
    const answer = askRoute({ ...YARD, body: { ...YARD.body, turning: { radius: 1, courses: [0, 90] } } });
    assert.ok(!answer.success);
    assert.deepEqual(answer.errors.map(({ path }) => path), ["$input.body.turning.courses[1]"]);
    const alone = planRoute(YARD);
    assert.ok(alone.success);
    assert.deepEqual(answer.value, alone.value);
  });

  it("tells everything that it cannot plan without, and gives no way", (): void => {
    const answer = askRoute({ ...YARD, spacing: 0, body: { ...YARD.body, shapes: [], contacts: [], turning: { radius: 1, courses: [90] } } });
    assert.ok(!answer.success);
    assert.equal(answer.value, null);
    assert.deepEqual(answer.errors.map(({ path }) => path), [
      "$input.body.turning.courses[0]",
      "$input.spacing",
      "$input.body.shapes",
      "$input.body.contacts",
      "$input.body.turning.courses",
    ]);
  });
});
