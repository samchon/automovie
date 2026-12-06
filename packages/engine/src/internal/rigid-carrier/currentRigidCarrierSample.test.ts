import type { IAutoMovieMotionHumanProp, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRigidCarrierAdaptable } from "./IRigidCarrierAdaptable";
import type { IRigidCarrierAdapted } from "./IRigidCarrierAdapted";
import { currentRigidCarrierSample } from "./currentRigidCarrierSample";

const AT: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const MOTION: IAutoMovieMotionHumanProp.IMotion = () => AT;
const POINT: NonNullable<IAutoMovieMotionHumanProp["point"]> = () => () => undefined;

function prop(
  fields: Partial<IAutoMovieMotionHumanProp & IRigidCarrierAdaptable>,
): IAutoMovieMotionHumanProp & IRigidCarrierAdaptable {
  return { subject: "crate", frame: AT, points: {}, ...fields };
}

describe("currentRigidCarrierSample", () => {
  const adapted: IRigidCarrierAdapted = { motion: MOTION, point: POINT, holds: [] };

  test("returns the binding while the prop still owns the bound motion and point", () => {
    assert.equal(currentRigidCarrierSample(prop({ motion: MOTION, point: POINT, adapted })), adapted);
  });

  test("returns nothing without a binding", () => {
    assert.equal(currentRigidCarrierSample(prop({ motion: MOTION, point: POINT })), undefined);
  });

  test("returns nothing once the motion or the point was replaced", () => {
    assert.equal(currentRigidCarrierSample(prop({ motion: () => AT, point: POINT, adapted })), undefined);
    assert.equal(currentRigidCarrierSample(prop({ motion: MOTION, point: () => () => undefined, adapted })), undefined);
  });

  test("returns nothing for a motion read through an accessor, which may change per read", () => {
    const owner = prop({ point: POINT, adapted });
    Object.defineProperty(owner, "motion", { get: () => MOTION, enumerable: true });
    assert.equal(currentRigidCarrierSample(owner), undefined);
  });
});
