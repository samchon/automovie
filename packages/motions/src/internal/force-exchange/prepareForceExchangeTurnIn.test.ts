import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieIntegrateAirborneRotation, IAutoMovieQuaternion } from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareForceExchangeTurnIn } from "./prepareForceExchangeTurnIn";

describe("prepareForceExchangeTurnIn", () => {
  test("composes the airborne flight orientation with the inverse heading into a unit relative turn", () => {
    const startRot: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    })(40);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(startRot);
    const flight: IAutoMovieIntegrateAirborneRotation.IFlight = {
      duration: 1,
      orientation: (t: number): IAutoMovieQuaternion =>
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(40 + 90 * t),
      angularVelocity: () => ({ x: 0, y: (90 * Math.PI) / 180, z: 0 }),
    };

    const read = prepareForceExchangeTurnIn(flight, inverse);
    // At t = 0, relative turn is identity (0 deg).
    assert.ok(
      nclose(
        AutoMovieEngineQuaternion.angle(read(0), AutoMovieEngineQuaternion.identity()),
        0,
        1e-9,
      ),
    );
    // At t = 1, relative turn is +90 deg about +Y.
    const expected = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    assert.ok(nclose(AutoMovieEngineQuaternion.angle(read(1), expected), 0, 1e-9));
  });
});
