import { AutoMovieEngineFilmTolerance, AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isOnMeetingBearingSurface } from "./isOnMeetingBearingSurface";

describe("isOnMeetingBearingSurface", () => {
  /** A 0.4 × 0.2 × 0.4 m box; its top face lies 0.1 m above its centre. */
  const query = AutoMovieEnginePhysics.prepareShapeContact({
    kind: "box",
    id: "table",
    material: "wood",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    halfExtents: { x: 0.2, y: 0.1, z: 0.2 },
  });
  const pose: IAutoMovieRigidTransform = { position: { x: 1, y: 0.7, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const UP = { x: 0, y: 1, z: 0 };
  const top = (dy: number) => ({ x: 1.05, y: 0.8 + dy, z: -2.1 });

  test("accepts a point on the face whose outward normal it is given", () => {
    assert.equal(isOnMeetingBearingSurface(query, pose, top(0), UP), true);
    assert.equal(isOnMeetingBearingSurface(query, pose, top(0.5 * AutoMovieEngineFilmTolerance.SITE), UP), true);
    assert.equal(isOnMeetingBearingSurface(query, pose, top(-0.5 * AutoMovieEngineFilmTolerance.SITE), UP), true);
  });

  test("rejects a point beyond the site tolerance off the face", () => {
    assert.equal(isOnMeetingBearingSurface(query, pose, top(2 * AutoMovieEngineFilmTolerance.SITE), UP), false);
  });

  test("rejects a face whose normal opposes or is square to the given outward", () => {
    assert.equal(isOnMeetingBearingSurface(query, pose, top(0), { x: 0, y: -1, z: 0 }), false);
    assert.equal(isOnMeetingBearingSurface(query, pose, top(0), { x: 1, y: 0, z: 0 }), false);
  });
});
