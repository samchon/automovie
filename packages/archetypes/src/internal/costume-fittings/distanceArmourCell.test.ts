import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { distanceArmourCell } from "./distanceArmourCell";

describe("distanceArmourCell", (): void => {
  test("measures an axis-aligned face's plane from the centre", (): void => {
    const face: readonly IAutoMovieVector3[] = [
      { x: -1, y: -1, z: 2 },
      { x: 1, y: -1, z: 2 },
      { x: 1, y: 1, z: 2 },
      { x: -1, y: 1, z: 2 },
    ];
    assert.ok(Math.abs(distanceArmourCell(face, { x: 0, y: 0, z: 0 }) - 2) < 1e-12);
    assert.ok(
      Math.abs(distanceArmourCell(face, { x: 5, y: -3, z: 0.5 }) - 1.5) < 1e-12,
      "the plane, not the face's corners",
    );
  });

  test("measures the plane x + y + z = 3 at sqrt(3) whatever its winding", (): void => {
    const face: readonly IAutoMovieVector3[] = [
      { x: 3, y: 0, z: 0 },
      { x: 0, y: 3, z: 0 },
      { x: 0, y: 0, z: 3 },
    ];
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.ok(Math.abs(distanceArmourCell(face, origin) - Math.sqrt(3)) < 1e-12);
    assert.ok(
      Math.abs(distanceArmourCell([...face].reverse(), origin) - Math.sqrt(3)) <
        1e-12,
    );
  });
});
