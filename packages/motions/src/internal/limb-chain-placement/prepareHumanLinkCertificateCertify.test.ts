import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanLinkCertificateCertify } from "./prepareHumanLinkCertificateCertify";

/** Rounding of a sphere pair's distance, metres. */
const ROUNDING: number = 1e-12;

function at(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function solid(radius: number, x: number): AutoMovieEnginePhysicsGjkTypes.ISolid {
  const sphere: IAutoMoviePhysicalShape = {
    id: "s",
    material: "skin",
    kind: "sphere",
    radius,
    transform: at({ x: 0, y: 0, z: 0 }),
  };
  return AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(sphere)(at({ x, y: 0, z: 0 }));
}

// Two spheres' signed distance is their centres' less their radii, which GJK
// reads exactly on point cores (legacy test_motions_posture_link_certificate 1).
describe("prepareHumanLinkCertificateCertify", () => {
  const shape = solid(0.2, 1);

  test("is the least distance from the segment's solids to the shape less the offset", () => {
    // 1 - 0.1 - 0.2 - 0.05.
    assert.ok(Math.abs(prepareHumanLinkCertificateCertify(0.05)([solid(0.1, 0)], shape, -Infinity) - 0.65) <= ROUNDING);
    // The nearer solid at 0.5: 0.5 - 0.1 - 0.2 - 0.05.
    assert.ok(
      Math.abs(
        prepareHumanLinkCertificateCertify(0.05)([solid(0.1, 0), solid(0.1, 0.5)], shape, -Infinity) - 0.15,
      ) <= ROUNDING,
    );
  });
});
