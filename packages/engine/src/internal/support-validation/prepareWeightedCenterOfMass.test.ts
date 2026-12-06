import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWeightedCenterOfMass } from "./prepareWeightedCenterOfMass";

function resolved(bone: AutoMovieHumanoidBone, worldPosition: IAutoMovieVector3): IAutoMovieResolvedBone {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  return { bone, localRotation: identity, worldPosition, worldRotation: identity };
}

describe("prepareWeightedCenterOfMass", (): void => {
  test("bones are weighted by their segment fractions", (): void => {
    const read = prepareWeightedCenterOfMass(["hips", "leftFoot"]);
    const center: IAutoMovieVector3 = read([
      resolved("hips", { x: 0, y: 1, z: 0 }),
      resolved("leftFoot", { x: 1, y: 0, z: 0 }),
    ]);
    assert.ok(Math.abs(center.x - 1.45 / 15.65) < 1e-12);
    assert.ok(Math.abs(center.y - 14.2 / 15.65) < 1e-12);
    assert.equal(center.z, 0);
  });

  test("a bone the table omits takes the 0.2 fallback", (): void => {
    const read = prepareWeightedCenterOfMass(["hips", "leftToes"]);
    const center: IAutoMovieVector3 = read([
      resolved("hips", { x: 0, y: 0, z: 0 }),
      resolved("leftToes", { x: 14.4, y: 0, z: 0 }),
    ]);
    assert.ok(Math.abs(center.x - (0.2 * 14.4) / 14.4) < 1e-12);
  });

  test("a repeated bone counts once, at its last resolved position", (): void => {
    const read = prepareWeightedCenterOfMass(["hips", "hips"]);
    assert.deepEqual(
      read([
        resolved("hips", { x: 9, y: 9, z: 9 }),
        resolved("hips", { x: 1, y: 2, z: 4 }),
      ]),
      { x: 1, y: 2, z: 4 },
    );
  });
});
