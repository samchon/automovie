import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalShapeContactFeatureAtBand } from "../physical-shape-manifold/preparePhysicalShapeContactFeatureAtBand";
import { prepareSide } from "./prepareSide";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const BOX: IAutoMoviePhysicalShape = {
  kind: "box",
  id: "crate",
  material: "wood",
  halfExtents: { x: 1, y: 1, z: 1 },
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
};

describe("prepareSide", (): void => {
  const buildSide = prepareSide(
    preparePhysicalShapeContactFeatureAtBand(BOX),
    preparePhysicalShapeContactFeatureAtBand(BOX),
  );

  test("builds a multi-corner face patch in bone-local coordinates when two boxes meet face-to-face", (): void => {
    const poseA = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
    const poseB = { position: { x: 0, y: 1.9, z: 0 }, rotation: IDENTITY };
    const normal = { x: 0, y: 1, z: 0 };
    const side = buildSide(poseA, poseB, normal, 1e-6, -0.1, []);

    assert.deepEqual(side.normal, normal);
    assert.equal(side.separation, -0.1);
    assert.equal(side.witnesses.length, 4);
    for (const witness of side.witnesses) {
      assert.ok(Math.abs(witness.localA.y - 1) <= 1e-9);
      assert.ok(Math.abs(witness.localB.y + 1) <= 1e-9);
      assert.ok(Math.abs(witness.difference.y + 0.1) <= 1e-9);
    }
  });

  test("falls back to the supplied witness points when features produce an empty patch", (): void => {
    const emptySide = prepareSide(
      () => ({ vertices: [], planeNormal: null }),
      () => ({ vertices: [], planeNormal: null }),
    );
    const poseA = { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY };
    const poseB = { position: { x: 3, y: 0, z: 0 }, rotation: IDENTITY };
    const side = emptySide(poseA, poseB, { x: 1, y: 0, z: 0 }, 1e-6, -0.2, [
      { pointA: { x: 2.1, y: 0, z: 0 }, pointB: { x: 1.9, y: 0, z: 0 } },
    ]);
    assert.equal(side.witnesses.length, 1);
    assert.ok(Math.abs(side.witnesses[0]!.localA.x - 1.1) <= 1e-12);
    assert.ok(Math.abs(side.witnesses[0]!.localB.x + 1.1) <= 1e-12);
    assert.ok(Math.abs(side.witnesses[0]!.difference.x + 0.2) <= 1e-12);
  });
});
