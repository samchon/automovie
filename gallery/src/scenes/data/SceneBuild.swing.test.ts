import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SceneBuild } from "./SceneBuild";

describe("SceneBuild.swing", () => {
  test("matches compiler harmonicRelease AGM pendulum release kinematics and reuses a shared compiler", () => {
    const hips = { x: 0, y: 0.95, z: 0 };
    const pivot = { x: 0.8, y: 2.95, z: 0 };
    const drop = 0.25;
    const settle = 0.35;
    const floorOffset = 0.005;

    const compiler = new AutoMovieCompiler();
    try {
      const direct = compiler.motion.physics.harmonicRelease({
        hips,
        pivot,
        drop,
        floorOffset,
        landingRotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        settle,
      });
      assert.ok(direct.success);

      const viaShared = SceneBuild.swing(hips, pivot, { drop, settle, floorOffset }, compiler);
      const viaOwned = SceneBuild.swing(hips, pivot, { drop, settle, floorOffset });

      // The same calculation on the same numbers, so nothing may differ.
      const { landing, release, seconds } = direct.value;
      assert.deepEqual(viaShared, { landing, yaw: 90, release, seconds });
      assert.deepEqual(viaOwned, viaShared);

      // Exact nonlinear AGM quarter-period exceeds the small-angle linear approximation.
      const length = Math.hypot(pivot.x - hips.x, pivot.y - hips.y);
      const linearQuarter = (Math.PI / 2) * Math.sqrt(length / 9.80665);
      assert.ok(viaShared.release > linearQuarter);
      assert.ok(viaShared.landing.x > pivot.x);
      assert.ok(viaShared.seconds > viaShared.release + settle);
    } finally {
      compiler.close();
    }
  });

  test("a swing goes the way of its pivot and lands facing it, in eight headings", () => {
    const [reach, below, drop, settle, floorOffset] = [0.8, 2, 0.25, 0.35, 0.005];
    // The hips of a performer at the origin, a little ahead of their root.
    const hips = { x: 0.02, y: 0.95, z: 0.07 };
    const compiler = new AutoMovieCompiler();
    try {
      const along = [0, 45, 90, 135, 180, 225, 270, 315].map((yaw) => {
        const [x, z] = [Math.sin((yaw * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180)];
        const swing = SceneBuild.swing(
          hips,
          { x: hips.x + reach * x, y: hips.y + below, z: hips.z + reach * z },
          { drop, settle, floorOffset },
          compiler,
        );
        // Where the hips are once the root has turned by the heading.
        const landed = {
          x: swing.landing.x + hips.x * z + hips.z * x - hips.x,
          z: swing.landing.z + hips.z * z - hips.x * x - hips.z,
        };
        // Sums of a few numbers below 10 m round by less than a picometre.
        assert.ok(Math.abs(landed.x * z - landed.z * x) < 1e-12, `${yaw} leaves its plane`);
        const turned = ((swing.yaw - yaw) * Math.PI) / 180;
        assert.ok(Math.abs(Math.sin(turned)) < 1e-12 && Math.cos(turned) > 0, `${yaw} faces ${swing.yaw}`);
        return { ahead: landed.x * x + landed.z * z, height: swing.landing.y, seconds: swing.seconds };
      });
      for (const { ahead, height, seconds } of along) {
        assert.ok(ahead > reach);
        assert.ok(Math.abs(ahead - along[0]!.ahead) < 1e-12);
        assert.ok(Math.abs(height - along[0]!.height) < 1e-12);
        assert.ok(Math.abs(seconds - along[0]!.seconds) < 1e-12);
      }
    } finally {
      compiler.close();
    }
  });

  test("hips straight below the pivot need a heading and take the stated one", () => {
    const [hips, pivot] = [{ x: 0, y: 1, z: 0 }, { x: 0, y: 3, z: 0 }];
    const rest = { drop: 0.25, settle: 0.35, floorOffset: 0 };
    assert.throws(() => SceneBuild.swing(hips, pivot, rest), /yaw/);
    assert.equal(SceneBuild.swing(hips, pivot, { ...rest, yaw: 30 }).yaw, 30);
  });

  test("surfaces structured compiler refusal when pivot is not above hips", () => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.throws(
        () => SceneBuild.swing({ x: 0, y: 1, z: 0 }, { x: 0.8, y: 1, z: 0 }, { drop: 0.25, settle: 0.35, floorOffset: 0.005 }, compiler),
      );
    } finally {
      compiler.close();
    }
  });
});
