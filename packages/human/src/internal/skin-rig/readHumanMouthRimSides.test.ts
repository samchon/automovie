import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readHumanMouthRimSides } from "./readHumanMouthRimSides";

describe("readHumanMouthRimSides", (): void => {
  test("names a rim vertex's lip by the band clocks it shares triangles with", (): void => {
    const owners: string[] = ["trunk", "band.mouth"];
    // [owner, station, phase]: two rim vertices, the band's vertices near clock
    // 0 and near clock pi, and a trunk vertex off the rim.
    const coordinates: number[] = [
      [0, 0, 0],
      [0, 0, 0],
      [1, 1, -0.1],
      [1, 1, 0.1],
      [1, 1, Math.PI - 0.1],
      [1, 1, Math.PI + 0.1],
      [0, 5, 0],
    ].flat();
    const indices: number[] = [0, 2, 3, 1, 4, 5, 0, 1, 6];
    assert.deepEqual([...readHumanMouthRimSides(indices, coordinates, owners)], [1, -1, 0, 0, 0, 0, 0]);
  });

  test("names no side without a band", (): void => {
    assert.deepEqual([...readHumanMouthRimSides([0, 1, 2], [0, 0, 0, 0, 1, 0, 0, 1, 1], ["trunk"])], [0, 0, 0]);
  });
});
