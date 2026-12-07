import type { IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareAuthoredHumanBalanceRead } from "./prepareAuthoredHumanBalanceRead";

describe("prepareAuthoredHumanBalanceRead", () => {
  test("encloses every standing support point inside a 2D convex hull drawn from the base", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const { placed, hull } = prepareAuthoredHumanBalanceRead(context)(context.entry.posture);

    assert.ok(placed.centre.y > 0.4 * body.measure.stature);
    assert.ok(placed.centre.y < 0.7 * body.measure.stature);
    assert.ok(hull.length >= 3);
    assert.ok(hull.length <= placed.base.length);

    for (const corner of hull) {
      assert.ok(
        placed.base.some(
          (point: IAutoMovieVector3): boolean => point.x === corner.x && point.z === corner.z,
        ),
      );
    }

    // Every base point lies on the non-strict interior side of all directed hull edges in (x, z).
    const signs: number[] = [];
    for (let i: number = 0; i < hull.length; ++i) {
      const a: IAutoMovieVector3 = hull[i]!;
      const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
      const ex: number = b.x - a.x;
      const ez: number = b.z - a.z;
      for (const p of placed.base) {
        const cross: number = ex * (p.z - a.z) - ez * (p.x - a.x);
        if (Math.abs(cross) > 1e-9) signs.push(Math.sign(cross));
      }
    }
    assert.ok(signs.length > 0);
    assert.ok(signs.every((s: number): boolean => s === signs[0]));
  });
});
