import type { IAutoMovieEnvironmentWay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeWayPassage } from "./AutoMovieArchetypeWayPassage";

test("way passage declares ordered points, direction and gating joints for the environment", () => {
  const way = AutoMovieArchetypeWayPassage.way({
    id: "ascent",
    from: ["lower"],
    to: ["upper"],
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0.25, z: 0.5 },
      { x: 0, y: 1, z: 1.5 },
    ],
    support: "floor",
    width: 1.1,
    height: 2.2,
    direction: "from-to",
    joints: ["gate", "leaf"],
  });
  assert.deepEqual(way, {
    id: "ascent",
    from: ["lower"],
    to: ["upper"],
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0.25, z: 0.5 },
      { x: 0, y: 1, z: 1.5 },
    ],
    support: "floor",
    width: 1.1,
    height: 2.2,
    direction: "from-to",
    joints: ["gate", "leaf"],
  } satisfies IAutoMovieEnvironmentWay);
});

test("way passage omits unstated optional fields and keeps invalid authored values", () => {
  const way = AutoMovieArchetypeWayPassage.way({
    id: "gap",
    from: ["near"],
    to: ["far"],
    points: ["heel", "toe"],
    width: -1,
    joints: ["missing"],
  });
  assert.deepEqual(way, {
    id: "gap",
    from: ["near"],
    to: ["far"],
    points: ["heel", "toe"],
    width: -1,
    joints: ["missing"],
  });
  assert.equal("support" in way, false);
  assert.equal("height" in way, false);
  assert.equal("direction" in way, false);
});
