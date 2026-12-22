import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose, vclose } from "@automovie/config";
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

      const viaShared = SceneBuild.swing(hips, pivot, drop, settle, floorOffset, compiler);
      const viaOwned = SceneBuild.swing(hips, pivot, drop, settle, floorOffset);

      assert.ok(nclose(viaShared.release, direct.value.release));
      assert.ok(nclose(viaShared.seconds, direct.value.seconds));
      assert.ok(vclose(viaShared.landing, direct.value.landing));

      assert.ok(nclose(viaOwned.release, viaShared.release));
      assert.ok(nclose(viaOwned.seconds, viaShared.seconds));
      assert.ok(vclose(viaOwned.landing, viaShared.landing));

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

  test("surfaces structured compiler refusal when pivot is not above hips", () => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.throws(
        () => SceneBuild.swing({ x: 0, y: 1, z: 0 }, { x: 0.8, y: 1, z: 0 }, 0.25, 0.35, 0.005, compiler),
      );
    } finally {
      compiler.close();
    }
  });
});
