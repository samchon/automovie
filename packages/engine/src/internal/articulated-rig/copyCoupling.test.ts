import type { IAutoMovieJointCoupling } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { copyCoupling } from "./copyCoupling";

describe("copyCoupling", () => {
  test("copies admissible couplings apart from their input", () => {
    const table: IAutoMovieJointCoupling = {
      type: "table",
      leader: "drive",
      points: [
        { leader: 0, follower: 0 },
        { leader: 1, follower: 2 },
      ],
      reversible: true,
    };
    const copied = copyCoupling(table, "wheel");
    assert.deepEqual(copied, table);
    assert.notEqual(copied, table);
    if (copied.type === "table") assert.notEqual(copied.points[0], table.points[0]);
    assert.deepEqual(copyCoupling({ type: "ratio", leader: "drive", ratio: 0 }, "wheel"), { type: "ratio", leader: "drive", ratio: 0 });
  });

  test("refuses couplings that cannot be read or reversed, naming the label", () => {
    const refused: readonly [IAutoMovieJointCoupling, RegExp][] = [
      [{ type: "ratio", leader: "drive", ratio: 0, reversible: true }, /wheel reverses a zero ratio/],
      [{ type: "crankSlider", leader: "drive", crank: 0, rod: 3 }, /wheel needs a positive crank/],
      [{ type: "crankSlider", leader: "drive", crank: 1, rod: 1.5, offset: -0.5 }, /wheel needs a rod longer/],
      [{ type: "table", leader: "drive", points: [{ leader: 0, follower: 0 }] }, /wheel needs two table points/],
      [
        { type: "table", leader: "drive", points: [{ leader: 0, follower: 0 }, { leader: 0, follower: 1 }] },
        /wheel table leaders must increase/,
      ],
      [
        {
          type: "table",
          leader: "drive",
          points: [
            { leader: 0, follower: 0 },
            { leader: 1, follower: 1 },
            { leader: 2, follower: 0.5 },
          ],
          reversible: true,
        },
        /wheel reverses a table that is not strictly monotone/,
      ],
    ];
    for (const [coupling, error] of refused) assert.throws((): unknown => copyCoupling(coupling, "wheel"), error);
  });
});
