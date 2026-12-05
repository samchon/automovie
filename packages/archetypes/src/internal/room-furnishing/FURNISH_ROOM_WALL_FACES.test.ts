import type { AutoMovieFurnishingWall } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { FURNISH_ROOM_WALL_FACES } from "./FURNISH_ROOM_WALL_FACES";

test("puts each wall's face on the room's edge with a unit normal back to the centre", (): void => {
  const [width, depth] = [8, 5];
  for (const wall of ["-z", "+z", "-x", "+x"] as const satisfies readonly AutoMovieFurnishingWall[]) {
    const [point, normal] = FURNISH_ROOM_WALL_FACES[wall](width, depth);
    const axis = wall[1] as "x" | "z";
    const sign: number = wall[0] === "-" ? -1 : 1;
    assert.equal(point[axis], (sign * (axis === "x" ? width : depth)) / 2);
    assert.equal(Math.hypot(normal.x, normal.y, normal.z), 1);
    // The normal points along the wall's axis, against its side.
    assert.equal(normal[axis], -sign);
    assert.equal(point.x * normal.x + point.y * normal.y + point.z * normal.z, -(axis === "x" ? width : depth) / 2);
  }
});
