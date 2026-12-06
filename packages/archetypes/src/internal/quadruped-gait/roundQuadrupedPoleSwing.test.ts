import type { IAutoMovieGeometry, IAutoMovieModelPart } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundQuadrupedPoleSwing } from "./roundQuadrupedPoleSwing";

function part(id: string, geometry: IAutoMovieGeometry): IAutoMovieModelPart {
  return { id, name: null, attachedBone: null, material: null, transform: null, geometry };
}

describe("roundQuadrupedPoleSwing", (): void => {
  test("reads the radius of a cylinder or capsule terminal", (): void => {
    assert.equal(
      roundQuadrupedPoleSwing("leftFore", [part("leftForePastern", { type: "primitive", shape: { type: "cylinder", radius: 0.03, height: 0.1 } })]),
      0.03,
    );
    assert.equal(
      roundQuadrupedPoleSwing("rightHind", [part("rightHindPastern", { type: "primitive", shape: { type: "capsule", radius: 0.04, height: 0.1 } })]),
      0.04,
    );
  });

  test("refuses a missing or unrounded terminal", (): void => {
    const box: IAutoMovieModelPart = part("leftForePastern", { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } });
    assert.throws((): number => roundQuadrupedPoleSwing("leftFore", [box]), RangeError);
    assert.throws((): number => roundQuadrupedPoleSwing("rightFore", [box]), RangeError);
  });
});
