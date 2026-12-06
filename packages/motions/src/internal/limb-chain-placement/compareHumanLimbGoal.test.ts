import type { IAutoMovieHumanLimbGoal, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { compareHumanLimbGoal } from "./compareHumanLimbGoal";

describe("compareHumanLimbGoal", () => {
  const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
  const goal = (point: IAutoMovieVector3, bend: IAutoMovieVector3): IAutoMovieHumanLimbGoal => ({
    point,
    bend,
  });

  test("orders by the point, then the bend, then the contact, then the rotation", () => {
    // Each row differs in one member only, the earlier members equal.
    const rows: readonly (readonly [IAutoMovieHumanLimbGoal, IAutoMovieHumanLimbGoal])[] = [
      [goal(v(0, 1, 0), v(9, 9, 9)), goal(v(0, 2, 0), v(0, 0, 0))],
      [goal(v(0, 1, 0), v(0, 1, 0)), goal(v(0, 1, 0), v(0, 2, 0))],
      [
        { ...goal(v(0, 1, 0), v(0, 1, 0)), contact: v(0, 0, 1) },
        { ...goal(v(0, 1, 0), v(0, 1, 0)), contact: v(0, 0, 2) },
      ],
      [
        { ...goal(v(0, 1, 0), v(0, 1, 0)), rotation: { x: 0, y: 0, z: 0, w: 0.5 } },
        { ...goal(v(0, 1, 0), v(0, 1, 0)), rotation: { x: 0, y: 0, z: 0, w: 1 } },
      ],
    ];
    for (const [a, b] of rows)
      assert.deepStrictEqual([compareHumanLimbGoal(a, b), compareHumanLimbGoal(b, a)], [-1, 1]);
  });

  test("puts an absent contact or rotation first", () => {
    const bare: IAutoMovieHumanLimbGoal = goal(v(0, 1, 0), v(0, 1, 0));
    assert.equal(compareHumanLimbGoal(bare, { ...bare, contact: v(0, 0, 0) }), -1);
    assert.equal(compareHumanLimbGoal(bare, { ...bare, rotation: { x: 0, y: 0, z: 0, w: 1 } }), -1);
  });

  test("tells a mirrored zero apart, negative first", () => {
    // The mirror of a point on the median plane carries x = -0.
    assert.equal(compareHumanLimbGoal(goal(v(-0, 1, 0), v(0, 1, 0)), goal(v(0, 1, 0), v(0, 1, 0))), -1);
  });

  test("ties goals whose geometry is the same, whatever their other members", () => {
    const bare: IAutoMovieHumanLimbGoal = goal(v(0.3, 1, 0.2), v(0.4, 1, 0));
    assert.equal(compareHumanLimbGoal(bare, { ...bare, planted: true, reach: "toward" }), 0);
  });
});
