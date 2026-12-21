import type { IAutoMovieRecoverySectionsInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { observeHumanBoneSections } from "./observeHumanBoneSections";

test("a cut through the root retains the shared loop and its emitting faces", () => {
  const input: IAutoMovieRecoverySectionsInput = {
    name: "root",
    verticesMm: [[0, 0, 0], [3, 0, 0], [0, 0, 3], [0, 3, 0]],
    triangles: [[0, 3, 1], [0, 2, 3], [0, 1, 2], [1, 3, 2]],
    axis: [0, 1, 0],
    reference: [1, 0, 0],
    coordinatesMm: [1, 2],
    toleranceMm: 0.01,
    maxSpans: 32,
    exactCoordinateAliases: false,
    sourceOrientationSign: 1,
    cornerDegrees: 45,
  };
  for (const [faces, owner] of [
    [[0, 1, 3], "limb"],
    [[0, 1], "shared"],
    [[2], "other"],
  ] as const) {
    const { observation, contours } = observeHumanBoneSections(input, new Set(faces));
    assert.equal(observation.type, "complete");
    assert.deepEqual(contours.map((row) => row.coordinateMm), [1, 2]);
    for (const row of contours) {
      assert.equal(row.owner, owner);
      assert.equal(row.publication.type, "closed");
      assert.deepEqual(new Set(row.exactSourceTriangleIds), new Set([0, 1, 3]));
    }
  }
});
