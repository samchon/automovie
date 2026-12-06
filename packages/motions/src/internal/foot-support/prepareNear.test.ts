import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { Endpoint } from "./Endpoint";
import type { IRectangle } from "./IRectangle";
import { prepareNear } from "./prepareNear";

describe("prepareNear", (): void => {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  // A 0.6 m by 0.4 m deck: its corners lie 0.3 m and 0.2 m off its centre.
  const extent: Endpoint = {
    axis: "from",
    frame: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: identity }),
    propFrame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    rests: true,
    origin: { x: 0, y: 0, z: 0 },
    rotation: identity,
    x: 0.3,
    z: 0.2,
  };
  const near: (a: IRectangle, b: IRectangle) => boolean = prepareNear(extent);
  const at = (x: number, rotation: IAutoMovieQuaternion = identity): IRectangle => ({
    origin: { x, y: 0.5, z: 0 },
    rotation,
  });
  const slip: number = AutoMovieEngineFilmTolerance.SLIP;

  test("holds two placements whose corners move within a planted foot's slip", (): void => {
    assert.equal(near(at(1), at(1)), true);
    assert.equal(near(at(1), at(1 + slip / 2)), true);
  });

  test("parts two placements moved beyond the slip", (): void => {
    assert.equal(near(at(1), at(1 + 2 * slip)), false);
  });

  test("parts a turn that keeps the centre but swings a corner beyond the slip", (): void => {
    // A 2° turn moves a corner 0.36 m out by about 12.6 mm.
    const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    })(2);
    assert.equal(near(at(1), at(1, turned)), false);
  });
});
