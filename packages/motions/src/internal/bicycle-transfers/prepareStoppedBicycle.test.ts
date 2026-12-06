import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStoppedBicycle } from "./prepareStoppedBicycle";

const STOP: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const PEDALS: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
  left: { x: -0.2, y: 0.25, z: 0 },
  right: { x: 0.2, y: 0.25, z: 0 },
};

describe("stopped bicycle", () => {
  it("accepts the same orientation with either quaternion sign", () => {
    const stopped = prepareStoppedBicycle(STOP, PEDALS);
    assert.equal(stopped(STOP, PEDALS), true);
    assert.equal(
      stopped({ ...STOP, rotation: { x: 0, y: 0, z: 0, w: -1 } }, PEDALS),
      true,
    );
  });

  it("detects frame movement and requires both pedals to stay parked", () => {
    const stopped = prepareStoppedBicycle(STOP, PEDALS);
    assert.equal(
      stopped({ ...STOP, position: { x: 0.5e-6, y: 0, z: 0 } }, PEDALS),
      true,
    );
    assert.equal(
      stopped({ ...STOP, position: { x: 2e-6, y: 0, z: 0 } }, PEDALS),
      false,
    );
    assert.equal(
      stopped(
        { ...STOP, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
        PEDALS,
      ),
      false,
    );
    assert.equal(stopped(STOP, { left: PEDALS.left }), false);
    assert.equal(
      stopped(STOP, { ...PEDALS, right: { x: 0.2, y: 0.26, z: 0 } }),
      false,
    );
  });
});
