import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { articulationJoint } from "./articulationJoint";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const couplingOf = SharedKinematics.couplingOf;

const FRAME = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("articulationJoint and couplingOf", (): void => {
  test("maps sliders to +X prismatic, buttons/pedals/triggers to -Y prismatic, unbounded cranks to continuous, and bounded wheels/hinges to revolute", (): void => {
    const slider = articulationJoint({
      id: "drawer",
      kind: "slider",
      frame: FRAME,
      extent: null,
      travel: 0.4,
    } as IAutoMovieAffordance);
    assert.deepEqual(slider, {
      type: "prismatic",
      axis: { x: 1, y: 0, z: 0 },
      limit: { type: "range", min: 0, max: 0.4 },
    });

    const button = articulationJoint({
      id: "press",
      kind: "button",
      frame: FRAME,
      extent: null,
      travel: 0.02,
    } as IAutoMovieAffordance);
    assert.equal(button.type, "prismatic");
    if (button.type === "prismatic") assert.deepEqual(button.axis, { x: 0, y: -1, z: 0 });

    const crank = articulationJoint({
      id: "crank",
      kind: "crank",
      frame: FRAME,
      extent: null,
      follows: { type: "ratio", id: "axle", ratio: 2, reversible: true },
    } as IAutoMovieAffordance);
    assert.deepEqual(crank, {
      type: "continuous",
      axis: { x: 0, y: 1, z: 0 },
      coupling: { type: "ratio", leader: "axle", ratio: 2, reversible: true },
    });

    const wheel = articulationJoint({
      id: "wheel",
      kind: "wheel",
      frame: FRAME,
      extent: null,
      travel: 90,
    } as IAutoMovieAffordance);
    assert.deepEqual(wheel, {
      type: "revolute",
      axis: { x: 0, y: 1, z: 0 },
      limit: { type: "range", min: -90, max: 90 },
    });

    const hinge = articulationJoint({
      id: "door",
      kind: "hinge",
      frame: FRAME,
      extent: null,
      travel: 90,
      reverse: 15,
    } as IAutoMovieAffordance);
    assert.deepEqual(hinge, {
      type: "revolute",
      axis: { x: 0, y: 1, z: 0 },
      limit: { type: "range", min: -15, max: 90 },
    });
  });

  test("copies coupling table points so caller edits do not mutate joint couplings", (): void => {
    const row = { leader: 0, follower: 10 };
    const mapped = couplingOf({
      type: "table",
      id: "cam",
      table: [row, { leader: 1, follower: 30 }],
    });
    row.follower = 999;
    assert.equal(mapped.type, "table");
    if (mapped.type === "table") assert.equal(mapped.points[0]!.follower, 10);
  });
});
