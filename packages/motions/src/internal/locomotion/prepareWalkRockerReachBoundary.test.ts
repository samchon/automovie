import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareWalkRockerReachBoundary } from "./prepareWalkRockerReachBoundary";

describe("prepareWalkRockerReachBoundary", () => {
  // Mutating shared scratch buffer verifies prepareWalkRockerReachBoundary copies its 3 basis samples at preparation.
  const scratch: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const radius = 0.2;
  function mutatingAnkle(pitch: number): IAutoMovieVector3 {
    const rad = (pitch * Math.PI) / 180;
    scratch.x = 0;
    scratch.y = -radius * Math.sin(rad);
    scratch.z = -radius * Math.cos(rad);
    return scratch;
  }

  test("locates the exact bisection-lattice boundary where the ankle orbit exits the leg reach sphere", () => {
    const reach = 0.85;
    const tolerance = 0.25;
    const boundary = prepareWalkRockerReachBoundary(mutatingAnkle, reach, tolerance);
    // Hip at (0, 0.82, 0): at pitch = 0, ankle is (0, 0, -0.2), distance = 0.844 < 0.85;
    // as pitch rises past ~1.765 deg, y drops below 0 and distance exceeds 0.85.
    const hip = { x: 0, y: 0.82, z: 0 };
    const candidate = boundary(hip, 0, 40);
    assert.ok(candidate !== undefined);

    const steps = 2 ** Math.ceil(Math.log2(40 / tolerance));
    const quantum = 40 / steps;
    const atCandidate = { ...mutatingAnkle(candidate) };
    const atNext = { ...mutatingAnkle(candidate + quantum) };
    assert.ok(AutoMovieEngineVector3.distance(atCandidate, hip) <= reach);
    assert.ok(AutoMovieEngineVector3.distance(atNext, hip) > reach);
  });

  test("returns undefined when the bracket is narrower than tolerance, spans a half turn, or misses the sphere", () => {
    const boundary = prepareWalkRockerReachBoundary(mutatingAnkle, 0.85, 0.5);
    const hip = { x: 0, y: 0.82, z: 0 };
    assert.equal(boundary(hip, 0, 0.5), undefined);
    assert.equal(boundary(hip, -90, 90), undefined);
    assert.equal(boundary({ x: 0, y: 3, z: 0 }, 0, 45), undefined);
  });
});
