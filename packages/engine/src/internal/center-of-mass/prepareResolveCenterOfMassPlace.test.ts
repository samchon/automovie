import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { prepareResolveCenterOfMassPlace } from "./prepareResolveCenterOfMassPlace";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const posed = (bone: "hips" | "spine", y: number): IAutoMovieResolvedBone => ({
  bone,
  localRotation: identity,
  worldPosition: { x: 0, y, z: 0 },
  worldRotation: identity,
});
const model = {
  mass: 4,
  segments: [
    { bone: "hips" as const, mass: 3, point: { x: 0, y: 0, z: 0.4 }, inertia: { x: 0, y: 0, z: 0 }, axes: identity },
    { bone: "spine" as const, mass: 1, point: { x: 0, y: 0.2, z: 0 }, inertia: { x: 0, y: 0, z: 0 }, axes: identity },
  ],
};

describe("prepareResolveCenterOfMassPlace", (): void => {
  test("is the mass-weighted mean of the segments placed on their posed bones", (): void => {
    const bones: IAutoMovieResolvedBone[] = [];
    bones[0] = posed("hips", 1); // BONE_NAMES: hips 0, spine 1
    bones[1] = posed("spine", 1.2);
    const place = prepareResolveCenterOfMassPlace(model)(bones);
    // (3 * (0, 1, 0.4) + 1 * (0, 1.4, 0)) / 4 = (0, 1.1, 0.3)
    assert.equal(place.x, 0);
    assert.ok(Math.abs(place.y - 1.1) <= 1e-15);
    assert.ok(Math.abs(place.z - 0.3) <= 1e-15);
  });

  test("refuses a pose missing a segment's bone, naming it", (): void => {
    const bones: IAutoMovieResolvedBone[] = [];
    bones[0] = posed("hips", 1);
    assert.throws((): unknown => prepareResolveCenterOfMassPlace(model)(bones), /needs the posed bone spine/);
  });
});
