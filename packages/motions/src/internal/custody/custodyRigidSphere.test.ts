import type {
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

import { testAffordance } from "../../../../../test/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { custodyRigidSphere } from "./custodyRigidSphere";

const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

const SPHERE: IAutoMoviePhysicalShapeSphere = {
  id: "ball",
  kind: "sphere",
  material: "rubber",
  radius: 0.11,
  transform: { position: { x: 0, y: 0.11, z: 0 }, rotation: ID },
};

function ballProp(
  overrides: Partial<IAutoMovieMotionHumanProp> = {},
): IAutoMovieMotionHumanProp {
  return {
    subject: "ball",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
    points: {},
    affordances: [testAffordance("grip", "handle", { x: 0, y: 0.11, z: 0 })],
    shapes: [SPHERE],
    ...overrides,
  };
}

describe("custodyRigidSphere", () => {
  test("returns the rigid sphere when portable and centred on centreSite, and rejects off-centre, dragged, or missing sites", () => {
    const prop = ballProp();
    assert.equal(custodyRigidSphere(prop, undefined), SPHERE);
    assert.equal(custodyRigidSphere(prop, "grip"), SPHERE);
    assert.equal(custodyRigidSphere(prop, "missing"), undefined);

    // Off-centre site rejected.
    const offCentre = ballProp({
      affordances: [testAffordance("grip", "handle", { x: 0.02, y: 0.11, z: 0 })],
    });
    assert.equal(custodyRigidSphere(offCentre, "grip"), undefined);

    // Aerodynamic drag rejected when centreSite is requested, allowed when omitted.
    const withDrag = ballProp({
      body: {
        mass: 0.5,
        centerOfMass: null,
        drag: { coefficient: 0.47, area: 0.038 },
      },
    });
    assert.equal(custodyRigidSphere(withDrag, "grip"), undefined);
    assert.equal(custodyRigidSphere(withDrag, undefined), SPHERE);
  });
});
