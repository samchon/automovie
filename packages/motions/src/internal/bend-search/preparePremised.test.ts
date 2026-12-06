import { AutoMovieEngineQuaternion, AutoMovieEngineSwivelJointReadings } from "@automovie/engine";
import type { IAutoMovieJointAxes, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePremised } from "./preparePremised";

describe("preparePremised", () => {
  const basis: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 0, z: 1 },
    twist: { x: 0, y: 1, z: 0 },
  };
  const premised = preparePremised(basis);
  const readingsOf = AutoMovieEngineSwivelJointReadings.prepareOf(basis);
  const flexed = (degrees: number): ((swivel: number) => IAutoMovieQuaternion) => {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(basis.flexion)(degrees);
    return (): IAutoMovieQuaternion => rotation;
  };

  test("admits readings taken from the same upper arm", () => {
    const upper = flexed(30);
    assert.equal(premised(upper, readingsOf(upper)), true);
  });

  test("rejects readings that disagree with the upper arm's own angles", () => {
    assert.equal(premised(flexed(60), readingsOf(flexed(30))), false);
  });
});
