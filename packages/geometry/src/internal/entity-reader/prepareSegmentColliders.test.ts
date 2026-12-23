import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { prepareReadSegmentFace } from "./prepareReadSegmentFace";
import { prepareSegmentColliders } from "./prepareSegmentColliders";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareSegmentColliders and prepareReadSegmentFace", (): void => {
  const boxShape: IAutoMoviePhysicalShape = {
    kind: "box",
    id: "forearm",
    material: "skin",
    halfExtents: { x: 0.05, y: 0.04, z: 0.15 },
    transform: { position: { x: 0, y: 0, z: 0.15 }, rotation: IDENTITY },
  };

  test("snapshots valid shapes, skips malformed RangeError shapes, and traces world surface frames on requested faces", (): void => {
    const badSphere: IAutoMoviePhysicalShape = {
      kind: "sphere",
      id: "bad",
      material: "skin",
      radius: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    };

    const colliders = prepareSegmentColliders([boxShape, badSphere])!;
    assert.ok(colliders !== undefined);
    assert.ok(Math.abs(colliders.min.x + 0.05) <= 1e-12 && Math.abs(colliders.max.x - 0.05) <= 1e-12);
    assert.ok(Math.abs(colliders.cast({ x: 0.15, y: 0, z: 0.15 }, { x: -1, y: 0, z: 0 }, 1)!.distance - 0.1) <= 1e-12);

    // Mutating caller's boxShape after preparation must not change the snapshotted collider!
    (boxShape.halfExtents as { x: number }).x = 99;
    assert.ok(Math.abs(colliders.cast({ x: 0.15, y: 0, z: 0.15 }, { x: -1, y: 0, z: 0 }, 1)!.distance - 0.1) <= 1e-12);

    // Trace the "left" (+X) face halfway along a 0.3 m link axis running along +Z from world (1, 2, 3):
    // station in link space is (0, 0, 0.15), +X ray hits x = +0.05 -> world hit = (1.05, 2, 3.15)!
    const leftFace = prepareReadSegmentFace(colliders, 0.5, "left");
    const hit = leftFace({ position: { x: 1, y: 2, z: 3 }, rotation: IDENTITY }, { x: 0, y: 0, z: 0.3 })!;
    assert.ok(hit !== undefined);
    assert.ok(Math.abs(hit.position.x - 1.05) <= 1e-9);
    assert.ok(Math.abs(hit.position.y - 2) <= 1e-9);
    assert.ok(Math.abs(hit.position.z - 3.15) <= 1e-9);

    // Ratio 5 places the station at z = 1.5 m, missing the [0, 0.3] collider completely -> undefined.
    const missed = prepareReadSegmentFace(colliders, 5, "left")(
      { position: { x: 1, y: 2, z: 3 }, rotation: IDENTITY },
      { x: 0, y: 0, z: 0.3 },
    );
    assert.equal(missed, undefined);

    assert.equal(prepareSegmentColliders([badSphere]), undefined);
  });
});
