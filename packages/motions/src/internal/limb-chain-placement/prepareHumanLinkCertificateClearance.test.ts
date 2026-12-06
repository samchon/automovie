import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanLinkCertificateClearance } from "./prepareHumanLinkCertificateClearance";

/** Rounding of a sphere pair's distance, metres. */
const ROUNDING: number = 1e-12;

function at(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function sphere(radius: number): IAutoMoviePhysicalShape {
  return { id: "s", material: "skin", kind: "sphere", radius, transform: at({ x: 0, y: 0, z: 0 }) };
}

function part(offset: number, radius: number): IAutoMovieMotionHumanAuditTangleModel.IPart {
  return {
    bone: "head",
    shapes: [sphere(radius)],
    probes: [],
    surface: 0,
    centre: { x: 0, y: 0, z: 0 },
    radius: 0,
    extent: 0,
    offset,
  };
}

function placed(x: number, radius: number): IAutoMovieMotionHumanColliders.IPlaced {
  return { bone: "head", pose: at({ x, y: 0, z: 0 }), shapes: [sphere(radius)] };
}

// Legacy test_motions_posture_link_certificate 2.
describe("prepareHumanLinkCertificateClearance", () => {
  const clearance = prepareHumanLinkCertificateClearance(part(0.05, 0.1), part(0.08, 0.2));

  test("is the shapes' least distance less the larger of the two offsets", () => {
    // 1 - 0.1 - 0.2 - 0.08.
    assert.ok(Math.abs(clearance(placed(0, 0.1), placed(1, 0.2)) - 0.62) <= ROUNDING);
  });

  test("is negative by the overlap and the offset where the shapes overlap", () => {
    // 0.2 - 0.3 - 0.08, and 0 - 0.3 - 0.08 at one centre.
    assert.ok(Math.abs(clearance(placed(0, 0.1), placed(0.2, 0.2)) + 0.18) <= ROUNDING);
    assert.ok(Math.abs(clearance(placed(0, 0.1), placed(0, 0.2)) + 0.38) <= ROUNDING);
  });
});
