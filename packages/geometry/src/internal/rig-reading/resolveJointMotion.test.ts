import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
} from "../../index";

describe("AutoMovieGeometryRigReadingOperations Stage C helpers", (): void => {
  test("resolveJointMotion upgrades 3-axis >= 85 deg joints to ball with handedness-corrected y range", (): void => {
    const rightHanded: readonly IAutoMovieModelProducts.IAxis[] = [
      { channel: "swingX", unit: "deg", direction: { x: 1, y: 0, z: 0 }, range: [-45, 45] },
      { channel: "swingY", unit: "deg", direction: { x: 0, y: 0, z: 1 }, range: [-30, 90] },
      { channel: "twist", unit: "deg", direction: { x: 0, y: 1, z: 0 }, range: [-60, 60] },
    ];
    // cross(twist=(0,1,0), side=(1,0,0)) = (0,0,-1); dot with middle=(0,0,1) is -1 -> flipped y range!
    const flipped = AutoMovieGeometryRigReadingOperations.resolveJointMotion(rightHanded);
    assert.equal(flipped.type, "ball");
    assert.deepEqual(flipped.y.range, { least: -90, most: 30 });

    // Flipping middle to (0, 0, -1) gives dot = +1 -> unflipped y range.
    const aligned = AutoMovieGeometryRigReadingOperations.resolveJointMotion([
      rightHanded[0]!,
      { ...rightHanded[1]!, direction: { x: 0, y: 0, z: -1 } },
      rightHanded[2]!,
    ]);
    assert.equal(aligned.type, "ball");
    assert.deepEqual(aligned.y.range, { least: -30, most: 90 });

    // Middle range strictly inside (-85, 85) stays as reversed parent-to-child axes.
    const small = AutoMovieGeometryRigReadingOperations.resolveJointMotion([
      rightHanded[0]!,
      { ...rightHanded[1]!, range: [-40, 40] },
      rightHanded[2]!,
    ]);
    assert.equal(small.type, "axes");
    assert.deepEqual(small.axes.map((a) => a.id), ["twist", "swingY", "swingX"]);

    // Locked [0, 0] axis is omitted unless single coupled axis.
    const locked: readonly IAutoMovieModelProducts.IAxis[] = [
      { channel: "slide", unit: "m", direction: { x: 0, y: 1, z: 0 }, range: [0, 0] },
    ];
    const uncoupled = AutoMovieGeometryRigReadingOperations.resolveJointMotion(locked, false);
    assert.equal(uncoupled.type, "axes");
    assert.equal(uncoupled.axes.length, 0);
    const coupled = AutoMovieGeometryRigReadingOperations.resolveJointMotion(locked, true);
    assert.equal(coupled.type, "axes");
    assert.equal(coupled.axes.length, 1);
    assert.equal(coupled.axes[0]!.motion, "slide");
  });

  test("projectHalfTurnAxis projects collinear frames via inverse rotation and rejects off-axis offsets", (): void => {
    const yAxis = { x: 0, y: 1, z: 0 };
    assert.deepEqual(AutoMovieGeometryRigReadingOperations.projectHalfTurnAxis(yAxis, undefined), yAxis);

    const quarterX = AutoMovieGeometryQuaternion.fromAxisAngleVector({
      x: Math.PI / 2,
      y: 0,
      z: 0,
    });
    // Collinear offset along +Y with +90 deg X rotation: inverse(-90 deg X) maps +Y to -Z.
    const projected = AutoMovieGeometryRigReadingOperations.projectHalfTurnAxis(yAxis, {
      position: { x: 0, y: 0.5, z: 0 },
      rotation: quarterX,
    });
    assert.ok(projected !== null);
    assert.ok(
      Math.abs(projected.x) < 1e-12 &&
        Math.abs(projected.y) < 1e-12 &&
        Math.abs(projected.z + 1) < 1e-12,
    );

    // Off-axis offset along +X is not collinear with +Y -> null.
    assert.equal(
      AutoMovieGeometryRigReadingOperations.projectHalfTurnAxis(yAxis, {
        position: { x: 0.2, y: 0.5, z: 0 },
        rotation: quarterX,
      }),
      null,
    );
  });
});
