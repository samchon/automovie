import type { AutoMovieFurnishingWall } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { furnishingWallFrame } from "./furnishingWallFrame";

// A 4 m by 2 m room: X runs from -2 to 2 and Z from -1 to 1.
describe("furnishingWallFrame", (): void => {
  test("faces a piece on each wall into the room and steps inward off the wall", (): void => {
    for (const [wall, heading, start, inward] of [
      ["-z", 0, [-2, -1], [-2, -0.5]],
      ["+z", 180, [2, 1], [2, 0.5]],
      ["+x", -90, [2, -1], [1.5, -1]],
      ["-x", 90, [-2, 1], [-1.5, 1]],
    ] satisfies [AutoMovieFurnishingWall, number, [number, number], [number, number]][]) {
      const frame = furnishingWallFrame(wall, 4, 2);
      assert.equal(frame.heading, heading, wall);
      assert.deepEqual(frame.at(0, 0), start, wall);
      assert.deepEqual(frame.at(0, 0.5), inward, wall);
    }
  });

  test("chains the runs so each wall's run ends where the next one starts", (): void => {
    const order: AutoMovieFurnishingWall[] = ["-z", "+x", "+z", "-x"];
    order.forEach((wall: AutoMovieFurnishingWall, index: number): void => {
      const length: number = wall.endsWith("z") ? 4 : 2;
      const next: AutoMovieFurnishingWall = order[(index + 1) % order.length] ?? wall;
      assert.deepEqual(furnishingWallFrame(wall, 4, 2).at(length, 0), furnishingWallFrame(next, 4, 2).at(0, 0), `${wall} to ${next}`);
    });
  });
});
