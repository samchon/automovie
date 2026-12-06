import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IProjectileContinuePlacedWind } from "./IProjectileContinuePlacedWind";
import { PROJECTILE_CONTINUE_WIND_CLOCK } from "./PROJECTILE_CONTINUE_WIND_CLOCK";
import { placeProjectileContinueWind } from "./placeProjectileContinueWind";

describe("placeProjectileContinueWind", () => {
  const field = (point: IAutoMovieVector3, t: number): IAutoMovieVector3 => ({ x: point.x, y: 0, z: t });

  test("reads an authored wind at the continuation's offset", () => {
    const placed = placeProjectileContinueWind(field, 2);
    assert.deepEqual(placed({ x: 1, y: 0, z: 0 }, 0.5), { x: 1, y: 0, z: 2.5 });
    assert.deepEqual((placed as IProjectileContinuePlacedWind)[PROJECTILE_CONTINUE_WIND_CLOCK], { field, start: 2 });
  });

  test("adds a later offset to a placed wind's clock instead of nesting it", () => {
    const once = placeProjectileContinueWind(field, 2);
    const twice = placeProjectileContinueWind(once as IProjectileContinuePlacedWind, 1.5);
    assert.deepEqual(twice({ x: 0, y: 0, z: 0 }, 0.25), { x: 0, y: 0, z: 3.75 });
    const clock = (twice as IProjectileContinuePlacedWind)[PROJECTILE_CONTINUE_WIND_CLOCK]!;
    assert.equal(clock.field, field);
    assert.equal(clock.start, 3.5);
  });
});
