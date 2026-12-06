import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createNativePhysicalGeometryQueries } from "../physical-geometry/createNativePhysicalGeometryQueries";
import { prepareLinearizePhysicalSeparation } from "./prepareLinearizePhysicalSeparation";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const BOX: IAutoMoviePhysicalShape = {
  kind: "box",
  id: "crate",
  material: "wood",
  halfExtents: { x: 1, y: 1, z: 1 },
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
};

describe("prepareLinearizePhysicalSeparation", (): void => {
  const geometry = createNativePhysicalGeometryQueries();
  const linearize = prepareLinearizePhysicalSeparation(
    geometry,
    { body: "a", bone: "hips", shape: BOX },
    { body: "b", bone: "hips", shape: BOX },
  );

  test("tracks exact normal translation and corner-deepening rotation across a face contact patch", (): void => {
    const poseA = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
    const poseB = { position: { x: 0, y: 1.9, z: 0 }, rotation: IDENTITY };
    const row = linearize(poseA, poseB);

    // At the reference poses, linearized separation matches the overlap -0.1 m.
    assert.ok(Math.abs(row(poseA, poseB) + 0.1) <= 1e-12);

    // Lifting B by +0.04 m along +Y reduces overlap depth linearly to -0.06 m.
    const liftedB = { position: { x: 0, y: 1.94, z: 0 }, rotation: IDENTITY };
    assert.ok(Math.abs(row(poseA, liftedB) + 0.06) <= 1e-12);

    // Tilting B slightly about +Z deepens one patch corner below -0.1 m even with fixed centre!
    const halfAngle = 0.02;
    const tiltedB = {
      position: { x: 0, y: 1.9, z: 0 },
      rotation: { x: 0, y: 0, z: Math.sin(halfAngle), w: Math.cos(halfAngle) },
    };
    assert.ok(row(poseA, tiltedB) < -0.1 - 0.03);
  });

  test("returns identically zero for separated pairs or a pre-supplied null receipt", (): void => {
    const poseA = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
    const apartB = { position: { x: 0, y: 3, z: 0 }, rotation: IDENTITY };
    const separatedRow = linearize(poseA, apartB);
    assert.equal(separatedRow(poseA, { position: { x: 0, y: 1.5, z: 0 }, rotation: IDENTITY }), 0);

    const skippedRow = linearize(poseA, { position: { x: 0, y: 1.9, z: 0 }, rotation: IDENTITY }, null);
    assert.equal(skippedRow(poseA, poseA), 0);
  });
});
