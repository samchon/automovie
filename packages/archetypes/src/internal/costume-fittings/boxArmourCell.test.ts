import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boxArmourCell } from "./boxArmourCell";

describe("boxArmourCell", (): void => {
  test("spans every corner of the two bounds once", (): void => {
    const cell: ReturnType<typeof boxArmourCell> = boxArmourCell(
      "panel",
      { x: -1, y: 2, z: 0.5 },
      { x: 1, y: 3, z: 0.75 },
    );
    assert.equal(cell.id, "panel");
    const keys: string[] = cell.points.map(
      (p: IAutoMovieVector3): string => `${p.x},${p.y},${p.z}`,
    );
    assert.equal(new Set(keys).size, 8);
    for (const x of [-1, 1])
      for (const y of [2, 3])
        for (const z of [0.5, 0.75]) assert.ok(keys.includes(`${x},${y},${z}`));
  });

  for (const axis of ["x", "y", "z"] satisfies ("x" | "y" | "z")[])
    test(`refuses a panel without positive ${axis} extent`, (): void => {
      const low: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      const high: IAutoMovieVector3 = {
        x: axis === "x" ? 0 : 1,
        y: axis === "y" ? 0 : 1,
        z: axis === "z" ? 0 : 1,
      };
      assert.throws((): void => {
        boxArmourCell("flat", low, high);
      }, RangeError);
    });
});
