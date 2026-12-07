import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanStandoff } from "./prepareHumanStandoff";

describe("prepareHumanStandoff", () => {
  test("stops gap + chest short of the target on the floor and faces along the horizontal line", () => {
    const stop = prepareHumanStandoff(0.6, 0.15);
    // 3-4-5 horizontal triangle: dx = 3, dz = 4, d = 5, unit = (0.6, 0, 0.8), back = 0.75.
    const result = stop({ x: 1, y: 0.9, z: 2 }, { x: 4, y: 1.5, z: 6 });
    assert.ok(vclose(result.at, { x: 4 - 0.6 * 0.75, y: 0, z: 6 - 0.8 * 0.75 }, 1e-12));
    assert.ok(nclose(result.yaw, (Math.atan2(3, 4) * 180) / Math.PI, 1e-12));

    // Cardinal direction along -X -> yaw = -90 degrees.
    const west = stop({ x: 5, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
    assert.ok(vclose(west.at, { x: 0.75, y: 0, z: 0 }, 1e-12));
    assert.ok(nclose(west.yaw, -90, 1e-12));
  });

  test("refuses a target horizontally coincident with the starting point", () => {
    const stop = prepareHumanStandoff(0.5, 0.1);
    assert.throws(
      () => stop({ x: 2, y: 0, z: 3 }, { x: 2, y: 1.8, z: 3 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "target" &&
        error.value === null,
    );
  });
});
