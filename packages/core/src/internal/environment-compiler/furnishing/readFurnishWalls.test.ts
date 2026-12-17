import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose, vclose } from "@automovie/config";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IEnvironmentRoomSide } from "../IEnvironmentRoomSide";
import { readFurnishWalls } from "./readFurnishWalls";

describe("readFurnishWalls", (): void => {
  it("runs along both faces of a wall that grows thicker", (): void => {
    const walls = readFurnishWalls({
      // The wall at -z reaches 0.1 m further into the room from x = 3.
      outer: join([
        ["-z", 0, 0],
        ["-z", 3, 0],
        ["-z", 3, 0.1],
        ["+x", 5, 0.1],
        ["+z", 5, 4],
        ["-x", 0, 4],
      ]),
      holes: [],
      taken: [],
    });
    assert.deepEqual([...walls.keys()], ["-z", "+x", "+z", "-x"]);
    const wall = walls.get("-z")!;
    assert.ok(nclose(wall.length, 5, 1e-12));
    assert.deepEqual(
      wall.faces.map(({ from, to, depth }) => [from, to, depth]),
      [
        [0, 3, 0],
        [3, 5, 0.1],
      ],
    );
    const back = walls.get("+x")!;
    assert.ok(vclose(back.frame.translation, { x: 5, y: 0, z: 0.1 }, 1e-12));
    assert.ok(
      vclose(
        rotateVector(back.frame.rotation, { x: 0, y: 0, z: 1 }),
        { x: -1, y: 0, z: 0 },
        1e-12,
      ),
    );
  });
});

function join(
  corners: readonly (readonly [string, number, number])[],
): IEnvironmentRoomSide[] {
  return corners.map(([edge, x, y], at): IEnvironmentRoomSide => {
    const [, toX, toY] = corners[(at + 1) % corners.length]!;
    return { edge, from: { x, y }, to: { x: toX, y: toY } };
  });
}
